extends Control

var nodes = [
	{"id": "client", "name": "Your Phone", "pos": Vector2(540, 1600), "type": "client"},
	{"id": "v-fra", "name": "Frankfurt-1", "pos": Vector2(300, 1000), "type": "vpn", "rtt": 35},
	{"id": "v-ist", "name": "Istanbul-1", "pos": Vector2(780, 1000), "type": "vpn", "rtt": 18},
	{"id": "game", "name": "Game Server", "pos": Vector2(540, 400), "type": "target"}
]

var is_connected = false
var selected_node = nodes[2] # Istanbul default
var packet_scene = preload("res://scenes/packet.tscn")

func _ready():
	setup_ui()
	%ConnectBtn.pressed.connect(_on_connect_pressed)

func setup_ui():
	for node in nodes:
		if node.type == "vpn":
			var btn = Button.new()
			btn.text = node.name + " (" + str(node.rtt) + "ms)"
			btn.custom_minimum_size = Vector2(0, 100)
			btn.pressed.connect(func(): select_server(node))
			%VBox.add_child(btn)

func select_server(node):
	selected_node = node
	if is_connected: _on_connect_pressed() # Reconnect logic

func _on_connect_pressed():
	is_connected = !is_connected
	if is_connected:
		%ConnectBtn.text = "DISCONNECT"
		%ConnectBtn.modulate = Color.RED
		start_simulation()
	else:
		%ConnectBtn.text = "CONNECT NOW"
		%ConnectBtn.modulate = Color.WHITE
		%Value.text = "-- ms"

func start_simulation():
	while is_connected:
		spawn_packet()
		var real_ping = selected_node.rtt + randi() % 5
		%Value.text = str(real_ping) + " ms"
		%JitterValue.text = str(randi() % 3) + " ms"
		await get_tree().create_timer(0.5).timeout

func spawn_packet():
	var p = ColorRect.new()
	p.size = Vector2(20, 20)
	p.color = Color.CYAN
	$TopologyCanvas.add_child(p)
	
	# Animation: Client -> VPN -> Game
	var tween = create_tween()
	p.position = nodes[0].pos
	tween.tween_property(p, "position", selected_node.pos, 0.4)
	tween.tween_property(p, "position", nodes[3].pos, 0.4)
	tween.tween_callback(p.queue_free)

func _draw():
	# Draw background connections
	for node in nodes:
		if node.type == "vpn":
			draw_line(nodes[0].pos, node.pos, Color(1,1,1,0.1), 2.0)
			draw_line(node.pos, nodes[3].pos, Color(1,1,1,0.1), 2.0)
	
	# Draw active route
	if is_connected:
		draw_line(nodes[0].pos, selected_node.pos, Color.CYAN, 4.0)
		draw_line(selected_node.pos, nodes[3].pos, Color.CYAN, 4.0)

func _process(_delta):
	queue_redraw()
