extends Node
## Handles hit sparks, shockwave rings, speed lines, motion trails, flash, camera shake, and Super slow-motion.

var active_camera: Camera2D
var fx_layer: Node2D
var _shake_strength: float = 0.0
var _slowmo_timer: float = 0.0

func attach_scene(camera: Camera2D, layer: Node2D) -> void:
	active_camera = camera
	fx_layer = layer

func _process(delta: float) -> void:
	var real_delta := delta / maxf(0.05, Engine.time_scale)
	if _slowmo_timer > 0.0:
		_slowmo_timer -= real_delta
		if _slowmo_timer <= 0.0:
			Engine.time_scale = 1.0
	if active_camera and _shake_strength > 0.1:
		active_camera.offset = Vector2(
			randf_range(-_shake_strength, _shake_strength),
			randf_range(-_shake_strength, _shake_strength)
		)
		_shake_strength = maxf(0.0, _shake_strength - real_delta * 65.0)
	elif active_camera:
		active_camera.offset = Vector2.ZERO

func trigger_hitstop(duration: float = 0.06, slow_scale: float = 0.12) -> void:
	Engine.time_scale = slow_scale
	_slowmo_timer = maxf(_slowmo_timer, duration)

func trigger_shake(strength: float = 12.0) -> void:
	_shake_strength = maxf(_shake_strength, strength)

func spawn_hit_spark(world_pos: Vector2, color: Color = Color(1.0, 0.85, 0.2), count: int = 12, radius: float = 95.0) -> void:
	if fx_layer == null:
		return
	var spark := CPUParticles2D.new()
	spark.global_position = world_pos
	spark.emitting = true
	spark.one_shot = true
	spark.amount = count
	spark.lifetime = 0.28
	spark.explosiveness = 1.0
	spark.spread = 180.0
	spark.initial_velocity_min = radius * 1.4
	spark.initial_velocity_max = radius * 3.8
	spark.scale_amount_min = 4.0
	spark.scale_amount_max = 9.0
	spark.color = color
	fx_layer.add_child(spark)
	spark.finished.connect(spark.queue_free)

func spawn_shockwave(world_pos: Vector2, color: Color = Color(0.4, 0.9, 1.0)) -> void:
	if fx_layer == null:
		return
	var ring := Line2D.new()
	ring.width = 6.0
	ring.default_color = color
	ring.closed = true
	var pts := PackedVector2Array()
	for i in range(24):
		var a := (TAU / 24.0) * i
		pts.append(Vector2(cos(a), sin(a)) * 24.0)
	ring.points = pts
	ring.global_position = world_pos
	fx_layer.add_child(ring)
	var tw := ring.create_tween()
	tw.tween_property(ring, "scale", Vector2(4.2, 4.2), 0.26)
	tw.parallel().tween_property(ring, "modulate:a", 0.0, 0.26)
	tw.tween_callback(ring.queue_free)

func spawn_trail(source: AnimatedSprite2D, tint: Color) -> void:
	if fx_layer == null or source == null or source.sprite_frames == null:
		return
	var ghost := Sprite2D.new()
	ghost.texture = source.sprite_frames.get_frame_texture(source.animation, source.frame)
	ghost.flip_h = source.flip_h
	ghost.scale = source.global_scale
	ghost.global_position = source.global_position
	ghost.modulate = Color(tint.r, tint.g, tint.b, 0.55)
	fx_layer.add_child(ghost)
	var tw := ghost.create_tween()
	tw.tween_property(ghost, "modulate:a", 0.0, 0.22)
	tw.tween_callback(ghost.queue_free)
