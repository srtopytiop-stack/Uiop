extends Node
## Pooled Arcade SFX + BGM audio manager with per-fighter custom sound overrides.

const DEFAULT_SFX := {
	"hit_light": "res://Assets/Audio/hit_light.wav",
	"hit_heavy": "res://Assets/Audio/hit_heavy.wav",
	"hit_special": "res://Assets/Audio/hit_special.wav",
	"hit_super": "res://Assets/Audio/hit_super.wav",
	"block": "res://Assets/Audio/block.wav",
	"counter": "res://Assets/Audio/counter.wav",
	"whoosh": "res://Assets/Audio/whoosh.wav",
	"dash": "res://Assets/Audio/dash.wav",
	"tag": "res://Assets/Audio/tag.wav",
	"assist": "res://Assets/Audio/assist.wav",
	"ko": "res://Assets/Audio/ko.wav",
	"victory": "res://Assets/Audio/victory.wav"
}

var _players: Array[AudioStreamPlayer] = []
var _bgm_player: AudioStreamPlayer
var _stream_cache: Dictionary = {}
var sfx_enabled: bool = true
var bgm_enabled: bool = true

func _ready() -> void:
	for i in range(10):
		var p := AudioStreamPlayer.new()
		add_child(p)
		_players.append(p)
	_bgm_player = AudioStreamPlayer.new()
	add_child(_bgm_player)
	_load_default_bgm()

func _load_default_bgm() -> void:
	var path := "res://Assets/Audio/arcade_bgm.wav"
	if ResourceLoader.exists(path):
		var stream := load(path)
		if stream:
			_bgm_player.stream = stream
			_bgm_player.volume_db = linear_to_db(maxf(0.01, float(SaveManager.get_setting("bgm_volume", 0.55))))

func play_bgm(enabled: bool = true) -> void:
	bgm_enabled = enabled
	if not bgm_enabled:
		_bgm_player.stop()
		return
	if _bgm_player.stream and not _bgm_player.playing:
		_bgm_player.play()

func stop_bgm() -> void:
	_bgm_player.stop()

func play_sfx(key: String, pitch_variance: float = 0.06, custom_path: String = "") -> void:
	if not sfx_enabled:
		return
	var target_path := custom_path if not custom_path.is_empty() else str(DEFAULT_SFX.get(key, ""))
	if target_path.is_empty():
		return
	var stream := _get_stream(target_path)
	if stream == null:
		return
	for p in _players:
		if not p.playing:
			p.stream = stream
			p.volume_db = linear_to_db(maxf(0.01, float(SaveManager.get_setting("sfx_volume", 0.9))))
			p.pitch_scale = randf_range(1.0 - pitch_variance, 1.0 + pitch_variance)
			p.play()
			return
	# Fallback: reuse channel 0
	_players[0].stream = stream
	_players[0].play()

func _get_stream(path: String) -> AudioStream:
	if _stream_cache.has(path):
		return _stream_cache[path]
	var stream: AudioStream = null
	if path.begins_with("res://") and ResourceLoader.exists(path):
		stream = load(path)
	elif FileAccess.file_exists(path) and path.to_lower().ends_with(".wav"):
		stream = _load_external_wav(path)
	if stream:
		_stream_cache[path] = stream
	return stream

func _load_external_wav(path: String) -> AudioStreamWAV:
	var wav := AudioStreamWAV.load_from_file(path)
	return wav
