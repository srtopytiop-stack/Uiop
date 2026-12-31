class_name AnimationManager
extends Node
## Drives all 16 fighting game states with fallback resolution for 8x10 legacy packs.

const REQUIRED_STATES: PackedStringArray = [
	"idle", "walk", "run", "jump", "crouch",
	"light", "heavy", "special", "super",
	"block", "hit", "knockdown", "getup",
	"victory", "defeat", "taunt"
]

var sprite: AnimatedSprite2D
var current_state: String = "idle"
var anim_data: Dictionary = {}

func setup(target_sprite: AnimatedSprite2D, cfg: Dictionary) -> void:
	sprite = target_sprite
	anim_data = cfg.get("animations", {})
	play("idle")

func play(state_name: String, facing_right: bool = true) -> void:
	if sprite == null or sprite.sprite_frames == null:
		return
	current_state = state_name
	sprite.flip_h = not facing_right
	var resolved := _resolve_anim(state_name)
	if sprite.sprite_frames.has_animation(resolved):
		if sprite.animation != resolved or not sprite.is_playing():
			sprite.play(resolved)

func _resolve_anim(state_name: String) -> String:
	if sprite.sprite_frames.has_animation(state_name):
		return state_name
	match state_name:
		"run": return "walk"
		"crouch": return "block"
		"getup": return "knockdown"
		"defeat": return "knockdown"
		"taunt": return "victory"
		"super": return "special"
	return "idle"

func get_move_meta(state_name: String) -> Dictionary:
	return anim_data.get(state_name, {})
