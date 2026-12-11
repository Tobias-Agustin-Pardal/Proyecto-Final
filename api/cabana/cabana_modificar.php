<?php
require_once "../conexion.php";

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

$idCabana = isset($data["id_cabana"]) ? filter_var($data["id_cabana"], FILTER_VALIDATE_INT) : false;
$nombre = trim($data["nombre_cabana"] ?? "");
$valor = isset($data["valor_cabana"]) ? filter_var($data["valor_cabana"], FILTER_VALIDATE_FLOAT) : false;
$estado = strtolower(trim($data["estado_cabana"] ?? "disponible"));

$estadosPermitidos = array("disponible", "mantenimiento", "inabilitado");

if ($idCabana === false || $idCabana <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "ID de cabaña no válido"
    ));
    exit;
}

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
    $check = $pdo->prepare("SELECT id_cabana FROM cabanas WHERE id_cabana = :id");
    $check->execute(array(":id" => $idCabana));
    if (!$check->fetch()) {
        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "Cabaña no encontrada"
        ));
        exit;
    }

    $sql = "UPDATE cabanas
            SET nombre_cabana = :nombre,
                valor_cabana = :valor,
                estado_cabana = :estado
            WHERE id_cabana = :id";
    $stmt = $pdo->prepare($sql);
    $stmt->execute(array(
        ":nombre" => $nombre,
        ":valor" => round($valor, 2),
        ":estado" => $estado,
        ":id" => $idCabana
    ));

    $consulta = $pdo->prepare("SELECT id_cabana, nombre_cabana, valor_cabana, estado_cabana FROM cabanas WHERE id_cabana = :id");
    $consulta->execute(array(":id" => $idCabana));
    $cabanaActualizada = $consulta->fetch();

    echo json_encode(array(
        "ok" => true,
        "cabana" => $cabanaActualizada
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo modificar la cabaña"
    ));
}