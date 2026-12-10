# Mi Salud — Sistema Web de Gestión Médica

Aplicación web monolítica desarrollada en Java y Spring Boot para gestionar citas médicas, órdenes, documentos clínicos, historial de pacientes y portales diferenciados por rol.

> **Nota sobre evolución arquitectónica:** Existe una versión posterior desacoplada y dockerizada (React + API REST Spring Boot + PostgreSQL + JWT) en [jmolanoo/mi-salud-project](https://github.com/jmolanoo/mi-salud-project).

---

## Problema que resuelve

Centraliza la operación básica de una entidad de salud en un único sistema web con control de acceso por rol, facilitando el registro y verificación de pacientes, la programación y atención de citas médicas, la emisión de órdenes/resultados y el almacenamiento y consulta de documentos clínicos en PDF.

## Funcionalidades principales

- **Autenticación y seguridad personalizada:** Registro de pacientes, validación por código enviado por correo electrónico, creación de contraseña y autenticación con filtro y proveedor personalizados en Spring Security.
- **4 portales por rol:**
  - **Administrador:** gestión de personal médico, personal de soporte y solicitudes.
  - **Personal médico:** consulta de pacientes, agenda del día, historial de citas, atención de consultas y carga de documentos médicos.
  - **Personal de soporte:** gestión de pacientes, autorizaciones y consulta de información clínica básica.
  - **Paciente:** agendamiento de citas (por tipo y orden médica), consulta de historial, medicamentos, autorizaciones y descarga/previsualización de resultados.
- **Documentos y reportes:** manejo de archivos PDF clínicos e integración con JasperReports para generación de reportes.
- **Internacionalización (i18n):** soporte de mensajes en español, inglés y portugués (`messages_es.properties`, `messages_en.properties`, `messages_pt.properties`).

## Stack tecnológico

- **Lenguaje:** Java 17
- **Backend:** Spring Boot 3.3.5, Spring Web, Spring Security 6, Spring Data JPA (Hibernate), Spring Mail (SMTP), Lombok
- **Vistas / Frontend:** Thymeleaf (`thymeleaf-extras-springsecurity6`), HTML5, CSS3, JavaScript
- **Base de datos:** MySQL
- **Reportes:** JasperReports / JasperReports PDF
- **Construcción:** Maven (`mvnw` / `pom.xml`)

## Arquitectura por capas

```text
src/main/
├── java/co/usco/demo/
│   ├── config/        # SecurityConfig, CustomAuthenticationFilter/Provider, WebConfig
│   ├── controllers/   # Controladores MVC por rol (Admin, MedicalStaff, SupportStaff, Patient, Auth, Common)
│   ├── models/        # Entidades JPA (UserModel, RoleModel, AppointmentModel, OrderModel, DocumentModel)
│   ├── repositories/  # Interfaces Spring Data JPA
│   └── services/      # Lógica de negocio, correos, documentos e inicialización de datos
└── resources/
    ├── templates/     # Vistas Thymeleaf organizadas por rol y componentes compartidos
    ├── static/        # Hojas de estilo CSS, scripts JS e imágenes estáticas
    ├── application.properties
    └── messages_*.properties
```

## Instalación y ejecución local

1. **Requisitos previos:** Java 17+, MySQL 8+ y Maven (o el wrapper `./mvnw` incluido).
2. **Base de datos:** crear una base de datos MySQL llamada `mi_salud`:
   ```sql
   CREATE DATABASE mi_salud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. **Configuración:** revisar `src/main/resources/application.properties` (por defecto apunta a `localhost:3306/mi_salud` con usuario `root`) y definir opcionalmente las variables de entorno para correo SMTP:
   ```bash
   export MAIL_USERNAME="tu_correo@gmail.com"
   export MAIL_PASSWORD="tu_app_password"
   ```
4. **Ejecutar la aplicación:**
   ```bash
   ./mvnw spring-boot:run
   ```
   Luego abre `http://localhost:8080` en el navegador.

## Contribución individual

Proyecto académico (Universidad Surcolombiana — USCO) diseñado y programado **100% de forma individual desde cero**: modelado de base de datos, entidades JPA, repositorios, servicios, controladores MVC, configuración de Spring Security, integración de correos/PDF y vistas en Thymeleaf.

## Capturas / Demo

*(Pendiente agregar capturas de ejecución en vivo de los 4 portales en `docs/`.)*

## Limitaciones y mejoras futuras

- Agregar pruebas unitarias y de integración más allá de `DemoApplicationTests`.
- Externalizar completamente las credenciales de base de datos en variables de entorno (como en `application.properties` de producción).
- Añadir `Dockerfile` y `docker-compose.yml` para levantar la aplicación y MySQL con un solo comando (implementado en la versión desacoplada `mi-salud-project`).
