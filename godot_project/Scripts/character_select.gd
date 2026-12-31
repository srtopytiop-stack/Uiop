extends Control
## 3v3 Team and Stage selection screen.

@onready var stage_option: OptionButton = $Panel/VBox/StageOption
@onready var diff_option: OptionButton = $Panel/VBox/DiffOption
@onready var roster_label: Label = $Panel/VBox/RosterLabel

func _ready() -> void:
	CharacterManager.refresh_roster()
	for sid in StageManager.get_stage_ids():
		stage_option.add_item(str(StageManager.get_stage(sid)["name"]))
	diff_option.add_item("Easy")
	diff_option.add_item("Normal")
	diff_option.add_item("Arcade Hard")
	diff_option.selected = int(SaveManager.get_setting("difficulty", 1))
	roster_label.text = "Roster: " + ", ".join(CharacterManager.get_roster_ids())

func _on_start_pressed() -> void:
	var ids := StageManager.get_stage_ids()
	SaveManager.set_setting("selected_stage", ids[clampi(stage_option.selected, 0, ids.size() - 1)])
	SaveManager.set_setting("difficulty", diff_option.selected)
	get_tree().change_scene_to_file("res://Scenes/Main.tscn")

func _on_back_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/TitleScreen.tscn")
