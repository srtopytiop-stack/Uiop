extends Node
## Central arcade combat resolver: hitbox/hurtbox intersection, combos, juggle scaling,
## counter hits, block stun, cancel windows, knockback, and meter gain.

signal hit_landed(attacker_side: int, combo_count: int, damage: int, is_counter: bool, move_name: String)

var combo_counts: Array[int] = [0, 0]
var combo_timers: Array[float] = [0.0, 0.0]

func _process(delta: float) -> void:
	for side in range(2):
		if combo_timers[side] > 0.0:
			combo_timers[side] -= delta
			if combo_timers[side] <= 0.0:
				combo_counts[side] = 0

func resolve_attack(attacker: Node, defender: Node, move_name: String, move_meta: Dictionary) -> void:
	if defender.is_invulnerable():
		return
	var base_dmg := float(move_meta.get("damage", 65))
	var meter_gain := float(move_meta.get("meter_gain", 10))
	var hit_stun := float(move_meta.get("hit_stun", 0.25))
	var block_stun := float(move_meta.get("block_stun", 0.14))
	var kb: Array = move_meta.get("knockback", [180, -120])
	var dir := 1.0 if attacker.facing_right else -1.0
	var is_counter := bool(defender.is_attacking())
	var is_blocked := bool(defender.is_blocking()) and not is_counter

	var hit_pos: Vector2 = (attacker.global_position + defender.global_position) * 0.5 + Vector2(0, -88)

	if is_blocked:
		var chip := base_dmg * 0.14
		TeamManager.apply_damage(defender.side, chip, true)
		TeamManager.add_meter(attacker.side, meter_gain * 0.5)
		TeamManager.add_meter(defender.side, 6.0)
		defender.apply_block_stun(block_stun, Vector2(dir * float(kb[0]) * 0.45, 0))
		AudioManager.play_sfx("block")
		EffectsManager.spawn_hit_spark(hit_pos, Color(0.55, 0.9, 1.0), 8, 65.0)
		EffectsManager.trigger_shake(4.0)
		return

	combo_counts[attacker.side] += 1
	combo_timers[attacker.side] = 1.65
	var scaling := maxf(0.32, 1.0 - (combo_counts[attacker.side] - 1) * 0.08)
	var counter_mult := 1.25 if is_counter else 1.0
	var final_dmg := int(round(base_dmg * scaling * counter_mult))

	TeamManager.add_meter(attacker.side, meter_gain)
	TeamManager.add_meter(defender.side, meter_gain * 0.55)
	var is_ko := TeamManager.apply_damage(defender.side, float(final_dmg), false)

	var launch_y := float(kb[1]) if defender.is_on_floor() or move_meta.get("launcher", false) else minf(float(kb[1]), -240.0)
	defender.apply_hit_stun(hit_stun * (1.2 if is_counter else 1.0), Vector2(dir * float(kb[0]), launch_y), is_ko)

	var spark_color := Color(1.0, 0.35, 0.2) if move_name == "super" else (Color(0.3, 0.95, 1.0) if move_name == "special" else Color(1.0, 0.85, 0.2))
	EffectsManager.spawn_hit_spark(hit_pos, spark_color, 18 if move_name == "super" else 12, 130.0 if move_name == "super" else 90.0)
	if move_name == "special" or move_name == "super" or is_counter:
		EffectsManager.spawn_shockwave(hit_pos, spark_color)
	if move_name == "super":
		EffectsManager.trigger_hitstop(0.24, 0.14)
		EffectsManager.trigger_shake(20.0)
		AudioManager.play_sfx("hit_super")
	elif move_name == "special":
		EffectsManager.trigger_hitstop(0.09, 0.2)
		EffectsManager.trigger_shake(12.0)
		AudioManager.play_sfx("hit_special")
	elif move_name == "heavy":
		EffectsManager.trigger_hitstop(0.07, 0.25)
		EffectsManager.trigger_shake(9.0)
		AudioManager.play_sfx("hit_heavy")
	else:
		EffectsManager.trigger_shake(5.0)
		AudioManager.play_sfx("hit_light")
	if is_counter:
		AudioManager.play_sfx("counter")

	hit_landed.emit(attacker.side, combo_counts[attacker.side], final_dmg, is_counter, move_name)
