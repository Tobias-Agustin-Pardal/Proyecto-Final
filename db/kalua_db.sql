-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Servidor: 127.0.0.1
-- Tiempo de generación: 11-12-2026 a las 15:29:17
-- Versión del servidor: 10.4.32-MariaDB
-- Versión de PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Base de datos: `kalua_db`
--

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `asigna`
--

CREATE TABLE `asigna` (
  `id_cabana` int(11) NOT NULL,
  `id_reserva` int(11) NOT NULL,
  `precio` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cabanas`
--

CREATE TABLE `cabanas` (
  `id_cabana` int(11) NOT NULL,
  `nombre_cabana` varchar(100) NOT NULL,
  `valor_cabana` decimal(10,2) NOT NULL,
  `estado_cabana` varchar(30) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `cabanas`
--

INSERT INTO `cabanas` (`id_cabana`, `nombre_cabana`, `valor_cabana`, `estado_cabana`) VALUES
(4, 'Kalua 1', 80000.00, 'ocupada'),
(5, 'Kalua 2', 80000.00, 'disponible'),
(6, 'casa', 100000.00, 'inabilitado');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `cliente`
--

CREATE TABLE `cliente` (
  `dni_cliente` char(8) NOT NULL,
  `nombre_cliente` varchar(50) NOT NULL,
  `apellido_cliente` varchar(50) NOT NULL,
  `mail_cliente` varchar(100) DEFAULT NULL,
  `telefono_cliente` varchar(20) DEFAULT NULL,
  `saldo` decimal(10,2) DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `cliente`
--

INSERT INTO `cliente` (`dni_cliente`, `nombre_cliente`, `apellido_cliente`, `mail_cliente`, `telefono_cliente`, `saldo`) VALUES
('03034945', 'carla', 'sanchez', 'aaaaa@gmail.com', '1231235960', 0.00),
('09498394', 'jUAN', 'Alfonso', 'aabba@gmail.com', '8749389999', 0.00),
('12345678', 'Lucas', 'Martinez', 'abc@gmail.com', '1231231234', 0.00),
('23131231', 'Pepe', 'aaaa', 'aaavaa@gmail.com', '1921939485', 0.00),
('48165194', 'Tobias', 'Pardal', 'tpardal@obralapiedad.com.ar', '2910000000', 0.00),
('48165394', 'Pepe', 'sanchez', 'aabb@aa.com.ar', '2915228715', 0.00),
('93847318', 'Pepe', 'alvarez', '3123123123@dfasd.co.ar', '1231234567', 0.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `descuentos`
--

CREATE TABLE `descuentos` (
  `id_descuento` int(11) NOT NULL,
  `nombre_descuento` varchar(70) NOT NULL DEFAULT '',
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `porcentaje_desc` decimal(5,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `descuentos`
--

INSERT INTO `descuentos` (`id_descuento`, `nombre_descuento`, `fecha_inicio`, `fecha_fin`, `porcentaje_desc`) VALUES
(4, 'Descuento Verano', '2026-12-22', '2027-02-22', 10.00);

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `metodo_pago`
--

CREATE TABLE `metodo_pago` (
  `id_metodo` int(11) NOT NULL,
  `nombre_metodo` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `movimientos`
--

CREATE TABLE `movimientos` (
  `id_movimiento` int(11) NOT NULL,
  `fecha_mov` datetime NOT NULL,
  `tipo_mov` varchar(30) NOT NULL,
  `es_sena` tinyint(1) NOT NULL DEFAULT 0,
  `descripcion` varchar(255) DEFAULT NULL,
  `id_metodo` int(11) NOT NULL,
  `valor` decimal(10,2) NOT NULL DEFAULT 0.00
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `registro_mov`
--

CREATE TABLE `registro_mov` (
  `id_movimiento` int(11) NOT NULL,
  `id_reserva` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `reserva`
--

CREATE TABLE `reserva` (
  `id_reserva` int(11) NOT NULL,
  `fecha_creacion` datetime NOT NULL,
  `fecha_inicio` date NOT NULL,
  `fecha_fin` date NOT NULL,
  `precio_total` decimal(10,2) NOT NULL,
  `estado_reserva` varchar(30) NOT NULL,
  `dni_cliente` char(8) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `reserva`
--

INSERT INTO `reserva` (`id_reserva`, `fecha_creacion`, `fecha_inicio`, `fecha_fin`, `precio_total`, `estado_reserva`, `dni_cliente`) VALUES
(15, '2026-12-11 13:48:19', '2026-12-29', '2026-12-31', 175000.00, 'cancelada', '93847318'),
(16, '2026-12-11 13:55:04', '2026-12-23', '2027-01-01', 648000.00, 'cancelada', '48165194'),
(17, '2026-12-11 14:07:04', '2026-12-23', '2026-12-29', 452000.00, 'cancelada', '03034945'),
(18, '2026-12-11 14:28:16', '2026-12-14', '2026-12-21', 580000.00, 'cancelada', '12345678'),
(19, '2026-12-11 14:31:16', '2026-12-14', '2026-12-17', 260000.00, 'cancelada', '48165194'),
(20, '2026-12-11 14:50:31', '2026-12-16', '2026-12-18', 160000.00, 'cancelada', '03034945'),
(21, '2026-12-11 14:50:50', '2026-12-14', '2026-12-16', 160000.00, 'cancelada', '48165394'),
(22, '2026-12-11 14:51:45', '2026-12-14', '2026-12-17', 240000.00, 'cancelada', '03034945'),
(23, '2026-12-11 14:53:08', '2026-12-14', '2026-12-17', 240000.00, 'cancelada', '93847318'),
(24, '2026-12-11 14:54:34', '2026-12-14', '2026-12-17', 240000.00, 'cancelada', '23131231'),
(25, '2026-12-11 15:02:39', '2026-12-14', '2026-12-17', 240000.00, 'cancelada', '48165394'),
(26, '2026-12-11 15:05:22', '2026-12-12', '2026-12-15', 260000.00, 'pendiente', '48165394'),
(27, '2026-12-11 15:05:34', '2026-12-11', '2026-12-14', 240000.00, 'pendiente', '93847318'),
(28, '2026-12-11 15:13:08', '2026-12-17', '2026-12-19', 180000.00, 'en curso', '23131231');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `servicios`
--

CREATE TABLE `servicios` (
  `id_servicio` int(11) NOT NULL,
  `nombre_servicio` varchar(100) NOT NULL,
  `precio_servicio` decimal(10,2) NOT NULL,
  `descripcion` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Volcado de datos para la tabla `servicios`
--

INSERT INTO `servicios` (`id_servicio`, `nombre_servicio`, `precio_servicio`, `descripcion`) VALUES
(8, 'Ropa de blanco', 15000.00, 'aaaa'),
(9, 'Pileta', 20000.00, 'Acceso a pileta municipal');

-- --------------------------------------------------------

--
-- Estructura de tabla para la tabla `tiene`
--

CREATE TABLE `tiene` (
  `id_servicio` int(11) NOT NULL,
  `id_reserva` int(11) NOT NULL,
  `hora` time DEFAULT NULL,
  `fecha` date DEFAULT NULL,
  `precio` decimal(10,2) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Índices para tablas volcadas
--

--
-- Indices de la tabla `asigna`
--
ALTER TABLE `asigna`
  ADD PRIMARY KEY (`id_cabana`,`id_reserva`),
  ADD KEY `id_reserva` (`id_reserva`);

--
-- Indices de la tabla `cabanas`
--
ALTER TABLE `cabanas`
  ADD PRIMARY KEY (`id_cabana`);

--
-- Indices de la tabla `cliente`
--
ALTER TABLE `cliente`
  ADD PRIMARY KEY (`dni_cliente`),
  ADD UNIQUE KEY `mail_cliente` (`mail_cliente`);

--
-- Indices de la tabla `descuentos`
--
ALTER TABLE `descuentos`
  ADD PRIMARY KEY (`id_descuento`);

--
-- Indices de la tabla `metodo_pago`
--
ALTER TABLE `metodo_pago`
  ADD PRIMARY KEY (`id_metodo`);

--
-- Indices de la tabla `movimientos`
--
ALTER TABLE `movimientos`
  ADD PRIMARY KEY (`id_movimiento`),
  ADD KEY `id_metodo` (`id_metodo`);

--
-- Indices de la tabla `registro_mov`
--
ALTER TABLE `registro_mov`
  ADD PRIMARY KEY (`id_movimiento`,`id_reserva`),
  ADD KEY `id_reserva` (`id_reserva`);

--
-- Indices de la tabla `reserva`
--
ALTER TABLE `reserva`
  ADD PRIMARY KEY (`id_reserva`),
  ADD KEY `dni_cliente` (`dni_cliente`);

--
-- Indices de la tabla `servicios`
--
ALTER TABLE `servicios`
  ADD PRIMARY KEY (`id_servicio`);

--
-- Indices de la tabla `tiene`
--
ALTER TABLE `tiene`
  ADD PRIMARY KEY (`id_servicio`,`id_reserva`),
  ADD KEY `id_reserva` (`id_reserva`);

--
-- AUTO_INCREMENT de las tablas volcadas
--

--
-- AUTO_INCREMENT de la tabla `cabanas`
--
ALTER TABLE `cabanas`
  MODIFY `id_cabana` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- AUTO_INCREMENT de la tabla `descuentos`
--
ALTER TABLE `descuentos`
  MODIFY `id_descuento` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=5;

--
-- AUTO_INCREMENT de la tabla `metodo_pago`
--
ALTER TABLE `metodo_pago`
  MODIFY `id_metodo` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `movimientos`
--
ALTER TABLE `movimientos`
  MODIFY `id_movimiento` int(11) NOT NULL AUTO_INCREMENT;

--
-- AUTO_INCREMENT de la tabla `reserva`
--
ALTER TABLE `reserva`
  MODIFY `id_reserva` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=29;

--
-- AUTO_INCREMENT de la tabla `servicios`
--
ALTER TABLE `servicios`
  MODIFY `id_servicio` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=10;

--
-- Restricciones para tablas volcadas
--

--
-- Filtros para la tabla `asigna`
--
ALTER TABLE `asigna`
  ADD CONSTRAINT `asigna_ibfk_1` FOREIGN KEY (`id_cabana`) REFERENCES `cabanas` (`id_cabana`),
  ADD CONSTRAINT `asigna_ibfk_2` FOREIGN KEY (`id_reserva`) REFERENCES `reserva` (`id_reserva`);

--
-- Filtros para la tabla `movimientos`
--
ALTER TABLE `movimientos`
  ADD CONSTRAINT `movimientos_ibfk_1` FOREIGN KEY (`id_metodo`) REFERENCES `metodo_pago` (`id_metodo`);

--
-- Filtros para la tabla `registro_mov`
--
ALTER TABLE `registro_mov`
  ADD CONSTRAINT `registro_mov_ibfk_1` FOREIGN KEY (`id_movimiento`) REFERENCES `movimientos` (`id_movimiento`),
  ADD CONSTRAINT `registro_mov_ibfk_2` FOREIGN KEY (`id_reserva`) REFERENCES `reserva` (`id_reserva`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
