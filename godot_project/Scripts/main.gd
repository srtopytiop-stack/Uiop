extends Node2D
## Main 3v3 Arcade Battle Scene connecting all modular managers, MvC2-style HUD, and Android touch controls.

@onready var bg_sprite: Sprite2D = $StageLayer/Background
@onready var fx_layer: Node2D = $FXLayer
@onready var camera: Camera2D = $Camera2D
@onready var p1: Fighter = $Fighters/PlayerFighter
@onready var p2: Fighter = $Fighters/CpuFighter

@onready var p1_hp_bar: ProgressBar = $HUD/TopBar/P1Panel/HPBar
@onready var p2_hp_bar: ProgressBar = $HUD/TopBar/P2Panel/HPBar
@onready var p1_name: Label = $HUD/TopBar/P1Panel/NameLabel
@onready var p2_name: Label = $HUD/TopBar/P2Panel/NameLabel
@onready var timer_label: Label = $HUD/TopBar/TimerPanel/TimerLabel
@onready var combo_label: Label = $HUD/ComboLabel
@onready var p1_meter_bar: ProgressBar = $HUD/BottomBar/P1Meter
@onready var p2_meter_bar: ProgressBar = $HUD/BottomBar/P2Meter
@onready var announcement: Label = $HUD/AnnouncementLabel

var round_time: float = 99.0
var match_active: bool = true

func _ready() -> void:
	EffectsManager.attach_scene(camera, fx_layer)
	CombatManager.hit_landed.connect(_on_hit_landed)
	_setup_stage()
	_setup_teams()
	AudioManager.play_bgm(true)
	_show_announcement("FIGHT!")

func _setup_stage() -> void:
	var stage_id := str(SaveManager.get_setting("selected_stage", "clocktower"))
	var stage := StageManager.get_stage(stage_id)
	var bg_path := str(stage.get("background", "res://Assets/Stages/clocktower.jpg"))
	if ResourceLoader.exists(bg_path):
		bg_sprite.texture = load(bg_path)
	p1.floor_y = float(stage.get("floor_y", 612.0))
	p2.floor_y = float(stage.get("floor_y", 612.0))

func _setup_teams() -> void:
	var pt: Array = SaveManager.get_setting("player_team", ["rook", "vanta", "rook"])
	var ct: Array = SaveManager.get_setting("cpu_team", ["vanta", "rook", "vanta"])
	TeamManager.init_teams(pt, ct)
	p1.side = 0
	p1.is_cpu = false
	p1.opponent = p2
	p1.load_character(str(TeamManager.get_active_member(0)["id"]))
	p2.side = 1
	p2.is_cpu = true
	p2.difficulty = int(SaveManager.get_setting("difficulty", 1))
	p2.opponent = p1
	p2.load_character(str(TeamManager.get_active_member(1)["id"]))
	_update_hud()

func _process(delta: float) -> void:
	if not match_active:
		return
	round_time = maxf(0.0, round_time - delta)
	TeamManager.heal_bench_members(0, delta)
	TeamManager.heal_bench_members(1, delta)
	if Input.is_action_just_pressed("tag"):
		_perform_tag(0)
	if Input.is_action_just_pressed("assist"):
		_call_assist(0)
	_check_ko_and_end()
	_update_hud()

func _perform_tag(side: int) -> void:
	var next_idx := TeamManager.tag_next(side)
	if next_idx == -1:
		return
	var fighter := p1 if side == 0 else p2
	fighter.load_character(str(TeamManager.get_active_member(side)["id"]))
	AudioManager.play_sfx("tag")
	EffectsManager.spawn_shockwave(fighter.global_position + Vector2(0, -80), Color(0.35, 0.95, 1.0))
	_show_announcement("TAG IN!")

func _call_assist(side: int) -> void:
	if TeamManager.assist_cooldown[side] > 0.0:
		return
	TeamManager.assist_cooldown[side] = 5.0
	var fighter := p1 if side == 0 else p2
	AudioManager.play_sfx("assist")
	EffectsManager.spawn_hit_spark(fighter.global_position + Vector2(90 if fighter.facing_right else -90, -85), Color(1.0, 0.85, 0.25), 14, 110.0)
	_show_announcement("ASSIST!")

func _check_ko_and_end() -> void:
	for side in range(2):
		var active := TeamManager.get_active_member(side)
		if bool(active["ko"]):
			if TeamManager.is_team_defeated(side):
				match_active = false
				AudioManager.play_sfx("ko")
				AudioManager.play_sfx("victory")
				_show_announcement("PLAYER WINS!" if side == 1 else "CPU WINS!")
			else:
				_perform_tag(side)
	if round_time <= 0.0 and match_active:
		match_active = false
		var p_hp := float(TeamManager.get_active_member(0)["hp"])
		var c_hp := float(TeamManager.get_active_member(1)["hp"])
		_show_announcement("TIME OVER — PLAYER WINS!" if p_hp >= c_hp else "TIME OVER — CPU WINS!")

func _on_hit_landed(_side: int, combo_count: int, _dmg: int, is_counter: bool, move_name: String) -> void:
	if combo_count >= 2:
		combo_label.text = str(combo_count) + " HIT COMBO!"
	elif is_counter:
		combo_label.text = "COUNTER!"
	elif move_name == "super":
		combo_label.text = "SUPER!"

func _show_announcement(msg: String) -> void:
	announcement.text = msg
	announcement.modulate.a = 1.0
	var tw := create_tween()
	tw.tween_interval(1.1)
	tw.tween_property(announcement, "modulate:a", 0.0, 0.35)

func _update_hud() -> void:
	var m1 := TeamManager.get_active_member(0)
	var m2 := TeamManager.get_active_member(1)
	p1_hp_bar.max_value = float(m1["max_hp"])
	p1_hp_bar.value = float(m1["hp"])
	p2_hp_bar.max_value = float(m2["max_hp"])
	p2_hp_bar.value = float(m2["hp"])
	p1_name.text = str(m1["id"]).to_upper()
	p2_name.text = str(m2["id"]).to_upper()
	timer_label.text = str(int(ceilf(round_time)))
	p1_meter_bar.value = TeamManager.meter[0]
	p2_meter_bar.value = TeamManager.meter[1]

func _on_btn_light_pressed() -> void:
	p1.trigger_attack("light")

func _on_btn_heavy_pressed() -> void:
	p1.trigger_attack("heavy")

func _on_btn_special_pressed() -> void:
	p1.trigger_attack("special")

func _on_btn_super_pressed() -> void:
	p1.trigger_attack("super")

func _on_btn_tag_pressed() -> void:
	_perform_tag(0)

func _on_btn_assist_pressed() -> void:
	_call_assist(0)

func _on_btn_back_pressed() -> void:
	get_tree().change_scene_to_file("res://Scenes/TitleScreen.tscn")
