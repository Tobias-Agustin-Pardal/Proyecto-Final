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

if ($idCabana === false || $idCabana <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "ID de cabaña no válido"
    ));
    exit;
}

try {
    $check = $pdo->prepare("SELECT id_cabana, nombre_cabana FROM cabanas WHERE id_cabana = :id");
    $check->execute(array(":id" => $idCabana));
    if (!$check->fetch()) {
        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "Cabaña no encontrada"
        ));
        exit;
    }

    $stmtAsigna = $pdo->prepare("SELECT COUNT(*) AS total FROM asigna WHERE id_cabana = :id");
    $stmtAsigna->execute(array(":id" => $idCabana));
    $uso = $stmtAsigna->fetch();

    if ($uso && (int) $uso["total"] > 0) {
        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "No se puede dar de baja la cabaña porque tiene reservas asociadas. Podés dejarla como Inabilitado."
        ));
        exit;
    }

    $del = $pdo->prepare("DELETE FROM cabanas WHERE id_cabana = :id");
    $del->execute(array(":id" => $idCabana));

    echo json_encode(array(
        "ok" => true,
        "id_cabana" => $idCabana
    ));
} catch (PDOException $e) {
    if ($e->getCode() === "23000") {
        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "No se puede dar de baja la cabaña porque está vinculada a otros registros."
        ));
        exit;
    }
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo dar de baja la cabaña"
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo dar de baja la cabaña"
    ));
}