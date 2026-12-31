extends Node
## Discovers built-in characters (res://Characters/) and user packs (user://FighterPacks/).
## Parses JSON configs, builds SpriteFrames dynamically without touching combat engine code.

signal roster_updated

const BUILTIN_DIR := "res://Characters"
const USER_PACKS_DIR := "user://FighterPacks"

var characters: Dictionary = {}

func _ready() -> void:
	ensure_user_dir()
	refresh_roster()

func ensure_user_dir() -> void:
	if not DirAccess.dir_exists_absolute(USER_PACKS_DIR):
		DirAccess.make_dir_recursive_absolute(USER_PACKS_DIR)

func refresh_roster() -> void:
	characters.clear()
	_scan_directory(BUILTIN_DIR)
	_scan_directory(USER_PACKS_DIR)
	roster_updated.emit()

func _scan_directory(base_path: String) -> void:
	var dir := DirAccess.open(base_path)
	if dir == null:
		return
	dir.list_dir_begin()
	var entry := dir.get_next()
	while entry != "":
		if dir.current_is_dir() and not entry.begins_with("."):
			var cfg_path := base_path.path_join(entry).path_join("character.json")
			if FileAccess.file_exists(cfg_path):
				var cfg := _load_character_config(cfg_path, base_path.path_join(entry))
				if not cfg.is_empty():
					characters[str(cfg["id"])] = cfg
		entry = dir.get_next()
	dir.list_dir_end()

func _load_character_config(cfg_path: String, folder_path: String) -> Dictionary:
	var raw := FileAccess.get_file_as_string(cfg_path)
	var parsed: Variant = JSON.parse_string(raw)
	if typeof(parsed) != TYPE_DICTIONARY:
		push_warning("Invalid JSON in " + cfg_path)
		return {}
	var cfg: Dictionary = parsed
	cfg["_folder"] = folder_path
	if not cfg.has("id"):
		cfg["id"] = folder_path.get_file().to_lower()
	return cfg

func get_roster_ids() -> Array[String]:
	var ids: Array[String] = []
	for k in characters.keys():
		ids.append(str(k))
	ids.sort()
	return ids

func get_character(char_id: String) -> Dictionary:
	return characters.get(char_id, {})

func build_sprite_frames(char_id: String) -> SpriteFrames:
	var cfg := get_character(char_id)
	var frames := SpriteFrames.new()
	if cfg.is_empty():
		return frames
	var folder := str(cfg.get("_folder", ""))
	var sp: Dictionary = cfg.get("sprites", {})
	var sheet_rel := str(sp.get("sheet", "sprites.png"))
	var sheet_path := folder.path_join(sheet_rel)
	var tex := _load_texture(sheet_path)
	if tex == null:
		push_warning("Missing sprite sheet: " + sheet_path)
		return frames
	var cols := maxi(1, int(sp.get("columns", 8)))
	var rows := maxi(1, int(sp.get("rows", 10)))
	var cell_w := float(tex.get_width()) / float(cols)
	var cell_h := float(tex.get_height()) / float(rows)
	var anims: Dictionary = cfg.get("animations", {})
	for anim_name in anims.keys():
		var a: Dictionary = anims[anim_name]
		var row := clampi(int(a.get("row", 0)), 0, rows - 1)
		var start_f := clampi(int(a.get("start", 0)), 0, cols - 1)
		var end_f := clampi(int(a.get("end", cols - 1)), 0, cols - 1)
		var fps := maxf(1.0, float(a.get("fps", 10)))
		var loop := bool(a.get("loop", false))
		frames.add_animation(anim_name)
		frames.set_animation_speed(anim_name, fps)
		frames.set_animation_loop(anim_name, loop)
		var step := 1 if end_f >= start_f else -1
		var idx := start_f
		while true:
			var atlas := AtlasTexture.new()
			atlas.atlas = tex
			atlas.region = Rect2(idx * cell_w, row * cell_h, cell_w, cell_h)
			frames.add_frame(anim_name, atlas)
			if idx == end_f:
				break
			idx += step
	return frames

func load_portrait(char_id: String) -> Texture2D:
	var cfg := get_character(char_id)
	if cfg.is_empty():
		return null
	var folder := str(cfg.get("_folder", ""))
	var rel := str(cfg.get("sprites", {}).get("portrait", "portrait.jpg"))
	return _load_texture(folder.path_join(rel))

func _load_texture(path: String) -> Texture2D:
	if path.begins_with("res://") and ResourceLoader.exists(path):
		return load(path)
	if FileAccess.file_exists(path):
		var img := Image.load_from_file(path)
		if img != null:
			return ImageTexture.create_from_image(img)
	return null
