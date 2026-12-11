<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$stmt = $conn->prepare("UPDATE servicios SET nombre_servicio = ?, precio_servicio = ?, descripcion = ? WHERE id_servicio = ?");
$stmt->bind_param("sdsi", $datos["nombre_servicio"], $datos["precio_servicio"], $datos["descripcion"], $datos["id_servicio"]);

if ($stmt->execute()) {
    echo json_encode(["ok" => true]);
} else {
    echo json_encode(["ok" => false, "error" => $conn->error]);
}
$conn->close();
?>