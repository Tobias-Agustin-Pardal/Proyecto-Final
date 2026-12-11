<?php
header("Content-Type: application/json; charset=utf-8");

$rutasConexion = array(
    __DIR__ . "/../../conexion.php",
    __DIR__ . "/../conexion.php",
);

$cargada = false;
foreach ($rutasConexion as $ruta) {
    if (is_file($ruta)) {
        require_once $ruta;
        $cargada = true;
        break;
    }
}

if (!$cargada || !isset($pdo)) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "No se encontró conexion.php o \$pdo no está definido"
    ));
    exit;
}

if ($_SERVER["REQUEST_METHOD"] !== "GET") {
    http_response_code(405);
    echo json_encode(array(
        "ok" => false,
        "error" => "Método no permitido"
    ));
    exit;
}

$q = trim($_GET["q"] ?? "");
$telLimpioExpr = "REPLACE(REPLACE(REPLACE(REPLACE(REPLACE(telefono_cliente, ' ', ''), '-', ''), '(', ''), ')', ''), '+', '')";

try {
    $soloDigitos = preg_replace("/\D+/", "", $q);

    if ($q === "") {
        $sql = "SELECT dni_cliente, nombre_cliente, apellido_cliente, telefono_cliente, mail_cliente
                FROM cliente
                WHERE telefono_cliente IS NOT NULL AND TRIM(telefono_cliente) <> ''
                ORDER BY apellido_cliente ASC, nombre_cliente ASC
                LIMIT 50";
        $stmt = $pdo->prepare($sql);
        $stmt->execute();
    } elseif ($soloDigitos !== "") {
        $sql = "SELECT dni_cliente, nombre_cliente, apellido_cliente, telefono_cliente, mail_cliente
                FROM cliente
                WHERE {$telLimpioExpr} LIKE :patronDigitos
                   OR telefono_cliente LIKE :patronTexto
                ORDER BY apellido_cliente ASC, nombre_cliente ASC
                LIMIT 50";
        $stmt = $pdo->prepare($sql);
        $stmt->execute(array(
            ":patronDigitos" => "%" . $soloDigitos . "%",
            ":patronTexto" => "%" . $q . "%"
        ));
    } else {
        $sql = "SELECT dni_cliente, nombre_cliente, apellido_cliente, telefono_cliente, mail_cliente
                FROM cliente
                WHERE telefono_cliente LIKE :patronTexto
                ORDER BY apellido_cliente ASC, nombre_cliente ASC
                LIMIT 50";
        $stmt = $pdo->prepare($sql);
        $stmt->execute(array(":patronTexto" => "%" . $q . "%"));
    }

    $filas = $stmt->fetchAll();
    $clientes = array();

    foreach ($filas as $fila) {
        $clientes[] = array(
            "dni_cliente" => (string) $fila["dni_cliente"],
            "nombre_cliente" => (string) $fila["nombre_cliente"],
            "apellido_cliente" => (string) $fila["apellido_cliente"],
            "telefono_cliente" => (string) $fila["telefono_cliente"],
            "mail_cliente" => (string) ($fila["mail_cliente"] ?? "")
        );
    }

    echo json_encode(array(
        "ok" => true,
        "clientes" => $clientes
    ));
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(array(
        "ok" => false,
        "error" => "Error al buscar clientes por teléfono"
    ));
}