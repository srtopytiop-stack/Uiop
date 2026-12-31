extends Control
## Title menu launching Battle, Character Select, or Fighter Editor.

func _ready() -> void:
	AudioManager.play_bgm(false)

func _on_play_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/Main.tscn")

func _on_select_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/CharacterSelect.tscn")

func _on_editor_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/FighterEditor.tscn")
