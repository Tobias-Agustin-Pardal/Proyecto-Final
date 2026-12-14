
<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

define("TABLA_DESCUENTO", "descuentos");

$metodo = $_SERVER["REQUEST_METHOD"] ?? "POST";

if (!in_array($metodo, array("POST", "PUT"), true)) {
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

$idReserva = isset($data["id_reserva"])
    ? filter_var($data["id_reserva"], FILTER_VALIDATE_INT)
    : false;

$idCabana = isset($data["id_cabana"])
    ? filter_var($data["id_cabana"], FILTER_VALIDATE_INT)
    : false;

$fechaInicio = trim($data["fecha_desde"] ?? ($data["fecha_inicio"] ?? ""));
$fechaFin = trim($data["fecha_hasta"] ?? ($data["fecha_fin"] ?? ""));
$estadoReserva = strtolower(trim($data["estado_reserva"] ?? "pendiente"));

$servicios = isset($data["servicios"]) && is_array($data["servicios"])
    ? $data["servicios"]
    : array();

$cliente = isset($data["cliente"]) && is_array($data["cliente"])
    ? $data["cliente"]
    : array();

$nombre = trim($cliente["nombre"] ?? "");
$apellido = trim($cliente["apellido"] ?? "");
$dniRaw = trim($cliente["dni"] ?? "");
$telefono = trim($cliente["telefono"] ?? "");
$mail = trim($cliente["mail"] ?? "");

$dni = substr(preg_replace("/\D+/", "", $dniRaw), 0, 8);

// VALIDACIONES INICIALES

if ($idReserva === false || $idReserva <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "ID de reserva inválido"
    ));
    exit;
}

if ($idCabana === false || $idCabana <= 0) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "Seleccioná una cabaña válida"
    ));
    exit;
}

if ($nombre === "" || $apellido === "" || strlen($dni) < 7 || $telefono === "") {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "Completá nombre, apellido, un DNI válido y teléfono"
    ));
    exit;
}

// VALIDAR ESTADO DE LA RESERVA

$estadosPermitidos = array(
    "pendiente",
    "curso",
    "en curso",
    "en_curso",
    "finalizada",
    "finalizado",
    "cancelada",
    "cancelado"
);

if (!in_array($estadoReserva, $estadosPermitidos, true)) {
    $estadoReserva = "pendiente";
}

if ($estadoReserva === "curso" || $estadoReserva === "en_curso") {
    $estadoReserva = "en curso";
}

if ($estadoReserva === "finalizado") {
    $estadoReserva = "finalizada";
}

if ($estadoReserva === "cancelado") {
    $estadoReserva = "cancelada";
}

// VALIDAR FECHAS Y HORARIOS

$inicioCompleto = DateTime::createFromFormat("!Y-m-d H:i:s", $fechaInicio);
$finCompleto = DateTime::createFromFormat("!Y-m-d H:i:s", $fechaFin);

if (
    !$inicioCompleto ||
    !$finCompleto ||
    $inicioCompleto->format("Y-m-d H:i:s") !== $fechaInicio ||
    $finCompleto->format("Y-m-d H:i:s") !== $fechaFin ||
    $finCompleto <= $inicioCompleto
) {
    http_response_code(400);
    echo json_encode(array(
        "ok" => false,
        "error" => "Las fechas y horarios de estadía no son válidos"
    ));
    exit;
}

// FECHAS PARA CALCULAR NOCHES Y DESCUENTOS

$fechaInicioDia = $inicioCompleto->format("Y-m-d");
$fechaFinDia = $finCompleto->format("Y-m-d");

$dInicio = new DateTime($fechaInicioDia);
$dFin = new DateTime($fechaFinDia);

$dias = (int) $dInicio->diff($dFin)->days;

// CALCULAR DÍAS SUPERPUESTOS

function calcularDiasSuperpuestosMod(
    DateTime $inicioA,
    DateTime $finA,
    DateTime $inicioB,
    DateTime $finB
): int {
    $maxInicio = $inicioA > $inicioB
        ? clone $inicioA
        : clone $inicioB;

    $minFin = $finA < $finB
        ? clone $finA
        : clone $finB;

    if ($minFin <= $maxInicio) {
        return 0;
    }

    return (int) $maxInicio->diff($minFin)->days;
}

try {
    $pdo->beginTransaction();

    // 1. VERIFICAR QUE LA RESERVA EXISTA

    $stmtRes = $pdo->prepare(
        "SELECT id_reserva, dni_cliente, estado_reserva
         FROM reserva
         WHERE id_reserva = :id
         LIMIT 1
         FOR UPDATE"
    );

    $stmtRes->execute(array(":id" => $idReserva));
    $reservaActual = $stmtRes->fetch();

    if (!$reservaActual) {
        $pdo->rollBack();

        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "La reserva no existe"
        ));
        exit;
    }

    // 2. VERIFICAR LA CABAÑA

    $stmtCab = $pdo->prepare(
        "SELECT id_cabana, valor_cabana, estado_cabana
         FROM cabanas
         WHERE id_cabana = :id
         FOR UPDATE"
    );

    $stmtCab->execute(array(":id" => $idCabana));
    $cabana = $stmtCab->fetch();

    if (!$cabana) {
        $pdo->rollBack();

        http_response_code(404);
        echo json_encode(array(
            "ok" => false,
            "error" => "La cabaña seleccionada no existe"
        ));
        exit;
    }

    // 2A. VALIDAR ESTADO OPERATIVO DE LA CABAÑA

    $estadoCabana = strtolower(trim((string) $cabana["estado_cabana"]));

    $estadosCabanaPermitidos = array(
        "disponible",
        "ocupada",
        "en curso",
        "en_curso"
    );

    if (!in_array($estadoCabana, $estadosCabanaPermitidos, true)) {
        $pdo->rollBack();

        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "La cabaña no está habilitada para realizar reservas"
        ));
        exit;
    }

    // 2B. VERIFICAR QUE NO EXISTAN RESERVAS SUPERPUESTAS
    // Excluimos la reserva que estamos modificando.

    $sqlSolape = "SELECT r.id_reserva
                  FROM reserva r
                  INNER JOIN asigna a
                      ON a.id_reserva = r.id_reserva
                  WHERE a.id_cabana = :id_cabana
                    AND r.id_reserva <> :id_reserva
                    AND LOWER(TRIM(r.estado_reserva))
                        NOT IN (
                            'cancelada',
                            'cancelado',
                            'baja',
                            'finalizada',
                            'finalizado'
                        )
                    AND r.fecha_inicio < :fecha_fin
                    AND r.fecha_fin > :fecha_inicio
                  LIMIT 1";

    $stmtSolape = $pdo->prepare($sqlSolape);

    $stmtSolape->execute(array(
        ":id_cabana" => $idCabana,
        ":id_reserva" => $idReserva,
        ":fecha_inicio" => $fechaInicio,
        ":fecha_fin" => $fechaFin
    ));

    if ($stmtSolape->fetch()) {
        $pdo->rollBack();

        http_response_code(409);
        echo json_encode(array(
            "ok" => false,
            "error" => "La cabaña ya tiene otra reserva en ese horario"
        ));
        exit;
    }

    // 3. BUSCAR O ACTUALIZAR CLIENTE

    $stmtCli = $pdo->prepare(
        "SELECT dni_cliente
         FROM cliente
         WHERE dni_cliente = :dni
         LIMIT 1"
    );

    $stmtCli->execute(array(":dni" => $dni));
    $clienteExistente = $stmtCli->fetch();

    if ($clienteExistente) {
        $updCli = $pdo->prepare(
            "UPDATE cliente
             SET nombre_cliente = :nombre,
                 apellido_cliente = :apellido,
                 telefono_cliente = :telefono,
                 mail_cliente = :mail
             WHERE dni_cliente = :dni"
        );

        $updCli->execute(array(
            ":nombre" => $nombre,
            ":apellido" => $apellido,
            ":telefono" => $telefono,
            ":mail" => $mail,
            ":dni" => $dni
        ));
    } else {
        $insCli = $pdo->prepare(
            "INSERT INTO cliente (
                dni_cliente,
                nombre_cliente,
                apellido_cliente,
                telefono_cliente,
                mail_cliente,
                saldo
            )
            VALUES (
                :dni,
                :nombre,
                :apellido,
                :telefono,
                :mail,
                :saldo
            )"
        );

        $insCli->execute(array(
            ":dni" => $dni,
            ":nombre" => $nombre,
            ":apellido" => $apellido,
            ":telefono" => $telefono,
            ":mail" => $mail,
            ":saldo" => 0.00
        ));
    }

    // 4. VALIDAR SERVICIOS

    $serviciosValidados = array();
    $totalServicios = 0.0;

    foreach ($servicios as $srv) {
        $idSrv = isset($srv["id_servicio"])
            ? filter_var($srv["id_servicio"], FILTER_VALIDATE_INT)
            : false;

        if (
            $idSrv !== false &&
            $idSrv > 0 &&
            !isset($serviciosValidados[$idSrv])
        ) {
            $qSrv = $pdo->prepare(
                "SELECT id_servicio, precio_servicio
                 FROM servicios
                 WHERE id_servicio = :id"
            );

            $qSrv->execute(array(":id" => $idSrv));
            $filaSrv = $qSrv->fetch();

            if ($filaSrv) {
                $precioSrv = round((float) $filaSrv["precio_servicio"], 2);

                $fechaSrv = isset($srv["fecha"]) &&
                    preg_match("/^\d{4}-\d{2}-\d{2}$/", (string) $srv["fecha"])
                    ? (string) $srv["fecha"]
                    : date("Y-m-d");

                $horaSrv = isset($srv["hora"]) &&
                    preg_match("/^\d{2}:\d{2}(:\d{2})?$/", (string) $srv["hora"])
                    ? (
                        strlen((string) $srv["hora"]) === 5
                            ? (string) $srv["hora"] . ":00"
                            : (string) $srv["hora"]
                    )
                    : date("H:i:s");

                $serviciosValidados[$idSrv] = array(
                    "id_servicio" => (int) $filaSrv["id_servicio"],
                    "precio" => $precioSrv,
                    "fecha" => $fechaSrv,
                    "hora" => $horaSrv
                );

                $totalServicios += $precioSrv;
            }
        }
    }

    $totalServicios = round($totalServicios, 2);

    // 5. CALCULAR PRECIO DE LA CABAÑA

    $totalCabana = round(
        $dias * (float) $cabana["valor_cabana"],
        2
    );

    // 6. EVALUAR DESCUENTOS

    $descuentoAplicado = null;
    $porcentajeAplicado = 0.0;
    $montoDescuento = 0.0;

    if ($dias > 2) {
        $sqlDesc = "SELECT
                        id_descuento,
                        nombre_descuento,
                        porcentaje_desc,
                        fecha_inicio,
                        fecha_fin
                    FROM " . TABLA_DESCUENTO . "
                    WHERE fecha_inicio < :fecha_fin
                      AND fecha_fin > :fecha_inicio";

        $stmtDesc = $pdo->prepare($sqlDesc);

        $stmtDesc->execute(array(
            ":fecha_inicio" => $fechaInicioDia,
            ":fecha_fin" => $fechaFinDia
        ));

        $candidatos = $stmtDesc->fetchAll();

        foreach ($candidatos as $desc) {
            $dIniDesc = DateTime::createFromFormat(
                "Y-m-d",
                substr((string) $desc["fecha_inicio"], 0, 10)
            );

            $dFinDesc = DateTime::createFromFormat(
                "Y-m-d",
                substr((string) $desc["fecha_fin"], 0, 10)
            );

            if (!$dIniDesc || !$dFinDesc) {
                continue;
            }

            $dIniDesc->setTime(0, 0, 0);
            $dFinDesc->setTime(0, 0, 0);

            $diasCoincidentes = calcularDiasSuperpuestosMod(
                $dInicio,
                $dFin,
                $dIniDesc,
                $dFinDesc
            );

            $porc = (float) $desc["porcentaje_desc"];

            if ($diasCoincidentes >= 2 && $porc > $porcentajeAplicado) {
                $porcentajeAplicado = $porc;

                $descuentoAplicado = array(
                    "id_descuento" => (int) $desc["id_descuento"],
                    "nombre_descuento" => (string) $desc["nombre_descuento"],
                    "porcentaje_desc" => $porc,
                    "dias_coincidentes" => $diasCoincidentes
                );
            }
        }
    }

    if ($porcentajeAplicado > 0) {
        $montoDescuento = round(
            $totalCabana * ($porcentajeAplicado / 100),
            2
        );
    }

    $totalCabanaConDesc = round(
        max(0, $totalCabana - $montoDescuento),
        2
    );

    $precioTotal = round(
        $totalCabanaConDesc + $totalServicios,
        2
    );

    // 7. ACTUALIZAR RESERVA

    $updRes = $pdo->prepare(
        "UPDATE reserva
         SET fecha_inicio = :fecha_inicio,
             fecha_fin = :fecha_fin,
             precio_total = :precio_total,
             estado_reserva = :estado_reserva,
             dni_cliente = :dni_cliente
         WHERE id_reserva = :id_reserva"
    );

    $updRes->execute(array(
        ":fecha_inicio" => $fechaInicio,
        ":fecha_fin" => $fechaFin,
        ":precio_total" => $precioTotal,
        ":estado_reserva" => $estadoReserva,
        ":dni_cliente" => $dni,
        ":id_reserva" => $idReserva
    ));

    // 8. ACTUALIZAR O INSERTAR ASIGNACIÓN

    $stmtAsigna = $pdo->prepare(
        "SELECT id_reserva
         FROM asigna
         WHERE id_reserva = :id
         LIMIT 1"
    );

    $stmtAsigna->execute(array(":id" => $idReserva));

    if ($stmtAsigna->fetch()) {
        $updAsigna = $pdo->prepare(
            "UPDATE asigna
             SET id_cabana = :id_cabana,
                 precio = :precio
             WHERE id_reserva = :id_reserva"
        );

        $updAsigna->execute(array(
            ":id_cabana" => $idCabana,
            ":precio" => $totalCabanaConDesc,
            ":id_reserva" => $idReserva
        ));
    } else {
        $insAsigna = $pdo->prepare(
            "INSERT INTO asigna (
                id_cabana,
                id_reserva,
                precio
            )
            VALUES (
                :id_cabana,
                :id_reserva,
                :precio
            )"
        );

        $insAsigna->execute(array(
            ":id_cabana" => $idCabana,
            ":id_reserva" => $idReserva,
            ":precio" => $totalCabanaConDesc
        ));
    }

    // 9. SINCRONIZAR SERVICIOS

    $delTiene = $pdo->prepare(
        "DELETE FROM tiene
         WHERE id_reserva = :id_reserva"
    );

    $delTiene->execute(array(":id_reserva" => $idReserva));

    if (!empty($serviciosValidados)) {
        $insTiene = $pdo->prepare(
            "INSERT INTO tiene (
                id_servicio,
                id_reserva,
                hora,
                fecha,
                precio
            )
            VALUES (
                :id_servicio,
                :id_reserva,
                :hora,
                :fecha,
                :precio
            )"
        );

        foreach ($serviciosValidados as $srvItem) {
            $insTiene->execute(array(
                ":id_servicio" => $srvItem["id_servicio"],
                ":id_reserva" => $idReserva,
                ":hora" => $srvItem["hora"],
                ":fecha" => $srvItem["fecha"],
                ":precio" => $srvItem["precio"]
            ));
        }
    }

    // IMPORTANTE:
    // No modificamos estado_cabana.
    // La ocupación se determina mediante las fechas de las reservas.

    $pdo->commit();

    echo json_encode(array(
        "ok" => true,
        "id_reserva" => $idReserva,
        "id_cabana" => $idCabana,
        "dni_cliente" => $dni,
        "dias" => $dias,
        "precio_cabana_sin_descuento" => $totalCabana,
        "monto_descuento" => $montoDescuento,
        "precio_cabana" => $totalCabanaConDesc,
        "precio_servicios" => $totalServicios,
        "precio_total" => $precioTotal,
        "estado_reserva" => $estadoReserva,
        "descuento" => $descuentoAplicado
    ));

} catch (Exception $e) {
    if ($pdo->inTransaction()) {
        $pdo->rollBack();
    }

    http_response_code(500);

    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudo modificar la reserva"
    ));
}
