extends Node
## 3v3 Team state manager: active fighter tracking, recoverable red health, tag switching, and assist cooldowns.

signal team_changed(side: int)

const TEAM_SIZE := 3

var teams: Array[Array] = [[], []]
var active_index: Array[int] = [0, 0]
var meter: Array[float] = [0.0, 0.0]
var assist_cooldown: Array[float] = [0.0, 0.0]

func init_teams(p_ids: Array, c_ids: Array) -> void:
	teams = [[], []]
	active_index = [0, 0]
	meter = [0.0, 0.0]
	assist_cooldown = [0.0, 0.0]
	for i in range(TEAM_SIZE):
		var pid := str(p_ids[i % p_ids.size()])
		var cid := str(c_ids[i % c_ids.size()])
		var p_max := int(CharacterManager.get_character(pid).get("stats", {}).get("max_hp", 1000))
		var c_max := int(CharacterManager.get_character(cid).get("stats", {}).get("max_hp", 1000))
		teams[0].append({"id": pid, "hp": p_max, "max_hp": p_max, "red_hp": p_max, "ko": false})
		teams[1].append({"id": cid, "hp": c_max, "max_hp": c_max, "red_hp": c_max, "ko": false})

func get_active_member(side: int) -> Dictionary:
	return teams[side][active_index[side]]

func add_meter(side: int, amount: float) -> void:
	meter[side] = clampf(meter[side] + amount, 0.0, 300.0)

func spend_meter(side: int, cost: float) -> bool:
	if meter[side] < cost:
		return false
	meter[side] -= cost
	return true

func apply_damage(side: int, dmg: float, is_chip: bool = false) -> bool:
	var m: Dictionary = teams[side][active_index[side]]
	var min_hp := 1.0 if is_chip else 0.0
	m["hp"] = maxf(min_hp, float(m["hp"]) - dmg)
	m["red_hp"] = maxf(float(m["hp"]), float(m["red_hp"]) - dmg * 0.45)
	if float(m["hp"]) <= 0.0:
		m["ko"] = true
		return true
	return false

func heal_bench_members(side: int, delta: float) -> void:
	for i in range(teams[side].size()):
		if i != active_index[side] and not bool(teams[side][i]["ko"]):
			var m: Dictionary = teams[side][i]
			if float(m["hp"]) < float(m["red_hp"]):
				m["hp"] = minf(float(m["red_hp"]), float(m["hp"]) + 18.0 * delta)

func tag_next(side: int) -> int:
	for step in range(1, teams[side].size()):
		var idx := (active_index[side] + step) % teams[side].size()
		if not bool(teams[side][idx]["ko"]):
			active_index[side] = idx
			team_changed.emit(side)
			return idx
	return -1

func is_team_defeated(side: int) -> bool:
	for m in teams[side]:
		if not bool(m["ko"]):
			return false
	return true
