extends Node
## Persists player preferences, AI difficulty, teams, stage, and custom Android touch layout.

const SAVE_PATH := "user://save_data.json"

var data: Dictionary = {
	"difficulty": 1,
	"selected_stage": "clocktower",
	"player_team": ["rook", "vanta", "rook"],
	"cpu_team": ["vanta", "rook", "vanta"],
	"sfx_volume": 0.9,
	"bgm_volume": 0.55,
	"wins": 0,
	"losses": 0,
	"touch_layout": {
		"scale": 1.0,
		"opacity": 0.85,
		"buttons": {}
	}
}

func _ready() -> void:
	load_save()

func load_save() -> void:
	if not FileAccess.file_exists(SAVE_PATH):
		return
	var raw := FileAccess.get_file_as_string(SAVE_PATH)
	var parsed: Variant = JSON.parse_string(raw)
	if typeof(parsed) == TYPE_DICTIONARY:
		for key in parsed.keys():
			data[key] = parsed[key]

func save() -> void:
	var f := FileAccess.open(SAVE_PATH, FileAccess.WRITE)
	if f:
		f.store_string(JSON.stringify(data, "\t"))
		f.close()

func get_setting(key: String, default_value: Variant = null) -> Variant:
	return data.get(key, default_value)

func set_setting(key: String, value: Variant) -> void:
	data[key] = value
	save()
