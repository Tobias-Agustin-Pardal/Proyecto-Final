<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$stmt = $conn->prepare("INSERT INTO servicios (nombre_servicio, precio_servicio, descripcion) VALUES (?, ?, ?)");
$stmt->bind_param("sds", $datos["nombre_servicio"], $datos["precio_servicio"], $datos["descripcion"]);

if ($stmt->execute()) {
    echo json_encode(["ok" => true, "id_servicio" => $conn->insert_id]);
} else {
    echo json_encode(["ok" => false, "error" => $conn->error]);
}
$conn->close();
?>