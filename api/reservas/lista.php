<?php
header("Content-Type: application/json; charset=utf-8");
require_once __DIR__ . "/../conexion.php";

try {
    $sql = "SELECT
                r.id_reserva,
                r.fecha_creacion,
                r.fecha_inicio,
                r.fecha_fin,
                r.precio_total,
                r.estado_reserva,
                r.dni_cliente,
                c.nombre_cliente,
                c.apellido_cliente,
                c.mail_cliente,
                c.telefono_cliente,
                c.saldo,
                a.id_cabana,
                cb.nombre_cabana
            FROM reserva r
            LEFT JOIN cliente c ON c.dni_cliente = r.dni_cliente
            LEFT JOIN asigna a ON a.id_reserva = r.id_reserva
            LEFT JOIN cabanas cb ON cb.id_cabana = a.id_cabana
            ORDER BY r.id_reserva DESC";

    $stmt = $pdo->prepare($sql);
    $stmt->execute();
    $reservas = $stmt->fetchAll();

    if (!empty($reservas)) {
        $ids = array_column($reservas, "id_reserva");
        $ids = array_values(array_filter(array_map("intval", $ids)));

        if (!empty($ids)) {
            $placeholders = implode(",", array_fill(0, count($ids), "?"));
            $sqlSrv = "SELECT
                            t.id_reserva,
                            t.id_servicio,
                            t.hora,
                            t.fecha,
                            t.precio,
                            s.nombre_servicio
                        FROM tiene t
                        LEFT JOIN servicios s ON s.id_servicio = t.id_servicio
                        WHERE t.id_reserva IN ($placeholders)";
            $stmtSrv = $pdo->prepare($sqlSrv);
            $stmtSrv->execute($ids);
            $filasSrv = $stmtSrv->fetchAll();

            $porReserva = array();
            foreach ($filasSrv as $f) {
                $rid = (string) $f["id_reserva"];
                if (!isset($porReserva[$rid])) {
                    $porReserva[$rid] = array();
                }
                $porReserva[$rid][] = array(
                    "id_servicio" => (int) $f["id_servicio"],
                    "nombre_servicio" => (string) ($f["nombre_servicio"] ?? ("Servicio #" . $f["id_servicio"])),
                    "precio" => (float) $f["precio"],
                    "fecha" => $f["fecha"],
                    "hora" => $f["hora"]
                );
            }

            foreach ($reservas as &$r) {
                $rid = (string) $r["id_reserva"];
                $r["servicios"] = isset($porReserva[$rid]) ? $porReserva[$rid] : array();
            }
            unset($r);
        } else {
            foreach ($reservas as &$r) {
                $r["servicios"] = array();
            }
            unset($r);
        }
    }

    echo json_encode(array(
        "ok" => true,
        "reservas" => $reservas
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se pudieron obtener las reservas"
    ));
}