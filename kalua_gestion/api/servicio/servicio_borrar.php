<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$stmt = $conn->prepare("DELETE FROM servicios WHERE id_servicio = ?");
$stmt->bind_param("i", $datos["id_servicio"]);

if ($stmt->execute()) {
    echo json_encode(["ok" => true]);
} else {
    echo json_encode(["ok" => false, "error" => "No se puede borrar el servicio porque ya está asociado a una reserva."]);
}
$conn->close();
?>