extends Node
## Manages playable HD Arcade stages and animated parallax props.

const STAGES := {
	"clocktower": {
		"name": "Clocktower Courtyard",
		"name_ar": "ساحة برج الساعة",
		"background": "res://Assets/Stages/clocktower.jpg",
		"floor_y": 612.0,
		"ambient_tint": Color(1.0, 0.98, 0.92)
	},
	"sky_temple": {
		"name": "Sky Temple Dojo",
		"name_ar": "معبد السماء",
		"background": "res://Assets/Stages/sky_temple.jpg",
		"floor_y": 618.0,
		"ambient_tint": Color(1.0, 0.92, 0.85)
	},
	"iron_foundry": {
		"name": "Iron Foundry Arena",
		"name_ar": "حلبة المصهر الحديدي",
		"background": "res://Assets/Stages/iron_foundry.jpg",
		"floor_y": 620.0,
		"ambient_tint": Color(0.95, 0.96, 1.0)
	}
}

func get_stage(stage_id: String) -> Dictionary:
	return STAGES.get(stage_id, STAGES["clocktower"])

func get_stage_ids() -> Array[String]:
	return ["clocktower", "sky_temple", "iron_foundry"]
