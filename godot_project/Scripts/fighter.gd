class_name Fighter
extends CharacterBody2D
## Arcade 2D Fighter controller with 16 states, cancel windows, air dash, juggle physics, and 3-tier CPU AI.

@export var side: int = 0
@export var is_cpu: bool = false
@export var difficulty: int = 1

var character_id: String = "rook"
var config: Dictionary = {}
var facing_right: bool = true
var state: String = "idle"
var state_timer: float = 0.0
var has_hit_this_attack: bool = false
var air_dash_used: bool = false
var floor_y: float = 612.0

var anim_mgr: AnimationManager
var sprite: AnimatedSprite2D
var opponent: Fighter
var ai_think_timer: float = 0.0
var ai_intent: String = "idle"

const GRAVITY := 1950.0

func _ready() -> void:
	sprite = $AnimatedSprite2D
	anim_mgr = AnimationManager.new()
	add_child(anim_mgr)
	load_character(character_id)

func load_character(char_id: String) -> void:
	character_id = char_id
	config = CharacterManager.get_character(char_id)
	var frames := CharacterManager.build_sprite_frames(char_id)
	sprite.sprite_frames = frames
	var sc := float(config.get("sprites", {}).get("scale", 1.45))
	sprite.scale = Vector2(sc, sc)
	anim_mgr.setup(sprite, config)

func _physics_process(delta: float) -> void:
	if opponent:
		if state in ["idle", "walk", "run", "crouch", "block"]:
			facing_right = opponent.global_position.x >= global_position.x

	if state_timer > 0.0:
		state_timer -= delta
		if state_timer <= 0.0:
			_end_timed_state()

	velocity.y += GRAVITY * delta
	if is_cpu and state in ["idle", "walk", "run", "jump", "block"]:
		_process_ai(delta)
	elif not is_cpu:
		_process_player_input()

	if is_attacking() and not has_hit_this_attack and opponent:
		var meta := anim_mgr.get_move_meta(state)
		var atk_range := float(meta.get("range", 120))
		if absf(opponent.global_position.x - global_position.x) <= atk_range and absf(opponent.global_position.y - global_position.y) <= 135.0:
			has_hit_this_attack = true
			CombatManager.resolve_attack(self, opponent, state, meta)

	position += velocity * delta
	position.x = clampf(position.x, 85.0, 1195.0)
	if position.y >= floor_y:
		position.y = floor_y
		velocity.y = 0.0
		air_dash_used = false
		if state == "jump":
			state = "idle"
		elif state == "hit" and state_timer <= 0.05:
			state = "idle"

	anim_mgr.play(state, facing_right)

func _process_player_input() -> void:
	if state in ["hit", "knockdown", "getup", "defeat", "victory"]:
		return
	if is_attacking():
		_check_cancel_inputs()
		return
	var speed := float(config.get("stats", {}).get("walk_speed", 310))
	var dir := Input.get_axis("move_left", "move_right")
	if Input.is_action_pressed("block"):
		state = "block"
		velocity.x = 0.0
		return
	if Input.is_action_pressed("crouch") and is_on_floor_custom():
		state = "crouch"
		velocity.x = 0.0
		return
	if Input.is_action_just_pressed("dash"):
		do_dash(dir if dir != 0.0 else (1.0 if facing_right else -1.0))
		return
	if Input.is_action_just_pressed("jump") and is_on_floor_custom():
		velocity.y = -float(config.get("stats", {}).get("jump_force", 740))
		state = "jump"
	if Input.is_action_just_pressed("super_attack"):
		trigger_attack("super")
		return
	if Input.is_action_just_pressed("special_attack"):
		trigger_attack("special")
		return
	if Input.is_action_just_pressed("heavy_attack"):
		trigger_attack("heavy")
		return
	if Input.is_action_just_pressed("light_attack"):
		trigger_attack("light")
		return
	if Input.is_action_just_pressed("taunt") and is_on_floor_custom():
		state = "taunt"
		state_timer = 0.7
		return
	velocity.x = dir * speed
	if is_on_floor_custom():
		state = "walk" if absf(dir) > 0.1 else "idle"

func _check_cancel_inputs() -> void:
	var meta := anim_mgr.get_move_meta(state)
	var cancels: Array = meta.get("cancel_into", [])
	if Input.is_action_just_pressed("super_attack") and cancels.has("super"):
		trigger_attack("super")
	elif Input.is_action_just_pressed("special_attack") and cancels.has("special"):
		trigger_attack("special")
	elif Input.is_action_just_pressed("heavy_attack") and cancels.has("heavy"):
		trigger_attack("heavy")

func do_dash(dir: float) -> void:
	if not is_on_floor_custom():
		if air_dash_used:
			return
		air_dash_used = true
	var dspeed := float(config.get("stats", {}).get("dash_speed", 700))
	velocity.x = dir * dspeed
	state = "run"
	state_timer = 0.2
	AudioManager.play_sfx("dash")
	EffectsManager.spawn_trail(sprite, Color(0.4, 0.9, 1.0))

func trigger_attack(move_name: String) -> void:
	if move_name == "super" and not TeamManager.spend_meter(side, 100.0):
		return
	state = move_name
	has_hit_this_attack = false
	velocity.x *= 0.25
	match move_name:
		"light": state_timer = 0.28
		"heavy": state_timer = 0.44
		"special": state_timer = 0.56
		"super":
			state_timer = 0.85
			EffectsManager.spawn_trail(sprite, Color(1.0, 0.85, 0.2))
			EffectsManager.trigger_hitstop(0.18, 0.2)
	AudioManager.play_sfx("whoosh")

func apply_hit_stun(duration: float, knockback: Vector2, is_ko: bool) -> void:
	velocity = knockback
	state = "knockdown" if is_ko else "hit"
	state_timer = 1.4 if is_ko else duration

func apply_block_stun(duration: float, pushback: Vector2) -> void:
	velocity.x = pushback.x
	state = "block"
	state_timer = duration

func _end_timed_state() -> void:
	if state == "knockdown":
		var member := TeamManager.get_active_member(side)
		if bool(member.get("ko", false)):
			state = "defeat"
		else:
			state = "getup"
			state_timer = 0.35
	else:
		state = "idle"

func _process_ai(delta: float) -> void:
	if opponent == null:
		return
	ai_think_timer -= delta
	var dist := absf(opponent.global_position.x - global_position.x)
	var dir := 1.0 if opponent.global_position.x > global_position.x else -1.0
	var speed := float(config.get("stats", {}).get("walk_speed", 310))
	var aggression := 0.28 + difficulty * 0.26
	if ai_think_timer <= 0.0:
		ai_think_timer = maxf(0.12, 0.5 - difficulty * 0.14)
		if opponent.is_attacking() and dist < 170.0 and randf() < aggression:
			ai_intent = "block"
		elif dist < 130.0 and randf() < aggression:
			if TeamManager.meter[side] >= 100.0 and randf() < 0.35:
				trigger_attack("super")
				return
			elif randf() < 0.32:
				trigger_attack("special")
				return
			elif randf() < 0.5:
				trigger_attack("heavy")
				return
			else:
				trigger_attack("light")
				return
		elif dist > 150.0:
			ai_intent = "approach"
		else:
			ai_intent = "idle"
	match ai_intent:
		"approach":
			velocity.x = dir * speed * (0.75 + difficulty * 0.18)
			state = "walk"
		"block":
			velocity.x = 0.0
			state = "block"
		_:
			velocity.x = 0.0
			state = "idle"

func is_on_floor_custom() -> bool:
	return position.y >= floor_y - 2.0

func is_attacking() -> bool:
	return state in ["light", "heavy", "special", "super"]

func is_blocking() -> bool:
	return state == "block"

func is_invulnerable() -> bool:
	return state in ["knockdown", "getup", "defeat"]
