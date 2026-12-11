<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);

$stmt = $conn->prepare("UPDATE descuentos SET nombre_descuento = ?, porcentaje_desc = ?, fecha_inicio = ?, fecha_fin = ? WHERE id_descuento = ?");
$stmt->bind_param("sdssi", $datos["nombre_descuento"], $datos["porcentaje_descuento"], $datos["fecha_inicio"], $datos["fecha_fin"], $datos["id_descuento"]);

if ($stmt->execute()) {
    echo json_encode(["ok" => true]);
} else {
    echo json_encode(["ok" => false, "error" => $conn->error]);
}

$stmt->close();
$conn->close();
?>