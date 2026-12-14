<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Método no permitido"
    ));
    exit;
}

$rawInput = file_get_contents("php://input");
$data = json_decode($rawInput, true);
if (!is_array($data)) {
    $data = $_POST;
}

$fechaMov = trim($data["fecha_mov"] ?? "");
$tipoMov = strtolower(trim($data["tipo_mov"] ?? ""));
$esSena = !empty($data["es_sena"]) ? 1 : 0;
$descripcion = trim($data["descripcion"] ?? "");
$idMetodo = isset($data["id_metodo"]) ? filter_var($data["id_metodo"], FILTER_VALIDATE_INT) : 0;
$valor = isset($data["valor"]) ? filter_var($data["valor"], FILTER_VALIDATE_FLOAT) : false;

if (!in_array($tipoMov, array("ingreso", "egreso"), true)) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "Tipo de movimiento inválido"));
    exit;
}

if (!$idMetodo || $idMetodo <= 0) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "Seleccioná un método de pago válido"));
    exit;
}

if ($valor === false || $valor <= 0) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "El valor debe ser mayor a 0"));
    exit;
}

// Normalizar fecha/hora a Y-m-d H:i:s
$fechaNorm = str_replace("T", " ", $fechaMov);
if (preg_match("/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/", $fechaNorm)) {
    $fechaNorm .= ":00";
}
$dt = DateTime::createFromFormat("Y-m-d H:i:s", $fechaNorm);
if (!$dt) {
    http_response_code(400);
    echo json_encode(array("ok" => false, "error" => "La fecha del movimiento no es válida"));
    exit;
}

try {
    $sql = "INSERT INTO movimientos (fecha_mov, tipo_mov, es_sena, descripcion, id_metodo, valor)
            VALUES (:fecha_mov, :tipo_mov, :es_sena, :descripcion, :id_metodo, :valor)";
    $stmt = $pdo->prepare($sql);
    $stmt->execute(array(
        ":fecha_mov" => $dt->format("Y-m-d H:i:s"),
        ":tipo_mov" => $tipoMov,
        ":es_sena" => $esSena,
        ":descripcion" => $descripcion,
        ":id_metodo" => $idMetodo,
        ":valor" => round((float) $valor, 2)
    ));

    $idNuevo = (int) $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode(array(
        "ok" => true,
        "id_movimiento" => $idNuevo
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo guardar el movimiento: " . $e->getMessage()
    ));
}