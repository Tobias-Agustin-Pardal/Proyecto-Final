<?php
header("Content-Type: application/json; charset=UTF-8");
$conn = new mysqli("localhost", "root", "", "kalua_db");

if ($conn->connect_error) {
    echo json_encode(["ok" => false, "error" => "Error de conexión: " . $conn->connect_error]);
    exit;
}

$datos = json_decode(file_get_contents("php://input"), true);
$idDescuento = $datos["id_descuento"] ?? 0;

$stmt = $conn->prepare("DELETE FROM descuentos WHERE id_descuento = ?");
$stmt->bind_param("i", $idDescuento);

if ($stmt->execute()) {
    echo json_encode(["ok" => true]);
} else {
    echo json_encode(["ok" => false, "error" => "No se puede borrar el descuento porque ya está en uso o ocurrió un error."]);
}

$stmt->close();
$conn->close();
?>