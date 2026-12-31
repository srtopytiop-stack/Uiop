extends Control
## Standalone Fighter Creator & Pack Exporter for Android (user://FighterPacks/<id>/).

@onready var id_input: LineEdit = $Panel/VBox/IdInput
@onready var name_input: LineEdit = $Panel/VBox/NameInput
@onready var cols_spin: SpinBox = $Panel/VBox/GridRow/ColsSpin
@onready var rows_spin: SpinBox = $Panel/VBox/GridRow/RowsSpin
@onready var hp_spin: SpinBox = $Panel/VBox/StatsRow/HpSpin
@onready var dmg_spin: SpinBox = $Panel/VBox/StatsRow/DmgSpin
@onready var anim_json_edit: TextEdit = $Panel/VBox/AnimJsonEdit
@onready var preview_sprite: AnimatedSprite2D = $PreviewBox/PreviewSprite
@onready var status_label: Label = $Panel/VBox/StatusLabel
@onready var file_dialog: FileDialog = $FileDialog

var selected_sheet_path: String = ""
var selected_sound_path: String = ""
var _pick_mode: String = "sheet"

func _ready() -> void:
	anim_json_edit.text = JSON.stringify({
		"idle": {"row": 0, "start": 0, "end": 7, "fps": 9, "loop": true},
		"walk": {"row": 1, "start": 0, "end": 7, "fps": 12, "loop": true},
		"jump": {"row": 2, "start": 0, "end": 7, "fps": 12, "loop": false},
		"light": {"row": 3, "start": 0, "end": 7, "fps": 18, "loop": false, "damage": 65, "range": 115},
		"heavy": {"row": 4, "start": 0, "end": 7, "fps": 14, "loop": false, "damage": 110, "range": 135},
		"block": {"row": 5, "start": 0, "end": 7, "fps": 10, "loop": true},
		"hit": {"row": 6, "start": 0, "end": 7, "fps": 12, "loop": false},
		"special": {"row": 7, "start": 0, "end": 7, "fps": 16, "loop": false, "damage": 165, "range": 185},
		"knockdown": {"row": 8, "start": 0, "end": 7, "fps": 10, "loop": false},
		"victory": {"row": 9, "start": 0, "end": 7, "fps": 10, "loop": true}
	}, "\t")
	file_dialog.file_selected.connect(_on_file_selected)

func _on_pick_sheet_pressed() -> void:
	_pick_mode = "sheet"
	file_dialog.filters = PackedStringArray(["*.png, *.jpg, *.webp ; Sprite Sheets"])
	file_dialog.popup_centered_ratio(0.85)

func _on_pick_sound_pressed() -> void:
	_pick_mode = "sound"
	file_dialog.filters = PackedStringArray(["*.wav, *.ogg, *.mp3 ; Audio Clips"])
	file_dialog.popup_centered_ratio(0.85)

func _on_file_selected(path: String) -> void:
	if _pick_mode == "sheet":
		selected_sheet_path = path
		status_label.text = "Selected sheet: " + path.get_file()
		_refresh_preview()
	else:
		selected_sound_path = path
		status_label.text = "Selected sound: " + path.get_file()

func _refresh_preview() -> void:
	if selected_sheet_path.is_empty():
		return
	var img := Image.load_from_file(selected_sheet_path)
	if img == null:
		status_label.text = "Failed to load image."
		return
	var tex := ImageTexture.create_from_image(img)
	var cols := maxi(1, int(cols_spin.value))
	var rows := maxi(1, int(rows_spin.value))
	var sf := SpriteFrames.new()
	sf.add_animation("preview")
	sf.set_animation_speed("preview", 10.0)
	var cw := float(tex.get_width()) / float(cols)
	var ch := float(tex.get_height()) / float(rows)
	for c in range(cols):
		var at := AtlasTexture.new()
		at.atlas = tex
		at.region = Rect2(c * cw, 0, cw, ch)
		sf.add_frame("preview", at)
	preview_sprite.sprite_frames = sf
	preview_sprite.play("preview")

func _on_save_pack_pressed() -> void:
	var cid := id_input.text.strip_edges().to_lower().replace(" ", "_")
	if cid.is_empty():
		status_label.text = "Please enter an English ID."
		return
	var parsed: Variant = JSON.parse_string(anim_json_edit.text)
	if typeof(parsed) != TYPE_DICTIONARY:
		status_label.text = "Animation JSON is invalid."
		return
	var pack_dir := "user://FighterPacks".path_join(cid)
	DirAccess.make_dir_recursive_absolute(pack_dir.path_join("sounds"))
	if not selected_sheet_path.is_empty():
		DirAccess.copy_absolute(selected_sheet_path, pack_dir.path_join("sprites.png"))
	if not selected_sound_path.is_empty():
		DirAccess.copy_absolute(selected_sound_path, pack_dir.path_join("sounds/voice_attack." + selected_sound_path.get_extension()))
	var cfg := {
		"schema_version": "2.0",
		"id": cid,
		"name": name_input.text.strip_edges() if not name_input.text.strip_edges().is_empty() else cid.to_upper(),
		"sprites": {"sheet": "sprites.png", "columns": int(cols_spin.value), "rows": int(rows_spin.value), "scale": 1.45},
		"stats": {"max_hp": int(hp_spin.value), "walk_speed": 310, "jump_force": 740, "attack_range": 120},
		"animations": parsed
	}
	var f := FileAccess.open(pack_dir.path_join("character.json"), FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(cfg, "\t"))
		f.close()
	CharacterManager.refresh_roster()
	status_label.text = "Saved Fighter Pack to " + pack_dir

func _on_back_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/TitleScreen.tscn")
