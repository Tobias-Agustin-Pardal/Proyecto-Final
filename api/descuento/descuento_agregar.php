<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$stmt = $conn->prepare("INSERT INTO descuentos (nombre_descuento, porcentaje_desc, fecha_inicio, fecha_fin) VALUES (?, ?, ?, ?)");
$stmt->bind_param("sdss", $datos["nombre_descuento"], $datos["porcentaje_descuento"], $datos["fecha_inicio"], $datos["fecha_fin"]);

if ($stmt->execute()) {
    echo json_encode(["ok" => true, "id_descuento" => $conn->insert_id]);
} else {
    echo json_encode(["ok" => false, "error" => $conn->error]);
}

$stmt->close();
$conn->close();
?>