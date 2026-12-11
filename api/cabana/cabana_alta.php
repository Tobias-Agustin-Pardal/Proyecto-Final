<?php
require_once __DIR__ . "/../conexion.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Metodo no permitido"
    ));
    exit;
}

$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);
if (!is_array($data)) {
    $data = $_POST;
}

$nombre = trim($data["nombre_cabana"] ?? "");
$valor = isset($data["valor_cabana"]) ? filter_var($data["valor_cabana"], FILTER_VALIDATE_FLOAT) : false;
$estado = strtolower(trim($data["estado_cabana"] ?? "disponible"));

$estadosPermitidos = array("disponible", "mantenimiento", "inabilitado");

if ($nombre === "" || mb_strlen($nombre) > 100) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "El nombre de la cabaña es obligatorio y debe tener hasta 100 caracteres"
    ));
    exit;
}

if ($valor === false || $valor <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "El valor por noche debe ser un número mayor a 0"
    ));
    exit;
}

if (!in_array($estado, $estadosPermitidos, true)) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "Estado de cabaña no válido"
    ));
    exit;
}

try {
    $sql = "INSERT INTO cabanas (nombre_cabana, valor_cabana, estado_cabana) VALUES (:nombre, :valor, :estado)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute(array(
        ":nombre" => $nombre,
        ":valor" => round($valor, 2),
        ":estado" => $estado
    ));

    $idNuevo = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode(array(
        "ok" => true,
        "cabana" => array(
            "id_cabana" => $idNuevo,
            "nombre_cabana" => $nombre,
            "valor_cabana" => number_format((float) $valor, 2, ".", ""),
            "estado_cabana" => $estado
        )
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo crear la cabaña"
    ));
}