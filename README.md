<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/banner-light.svg">
  <img src="./docs/assets/banner-dark.svg" alt="Mi Salud — Plataforma Clínica Multi-Rol" width="100%">
</picture>

<p align="left">
  <img src="https://img.shields.io/badge/Java-17-1E3A8A?style=flat-square" alt="Java 17"/>
  <img src="https://img.shields.io/badge/Spring_Boot-3.3.5-0F766E?style=flat-square" alt="Spring Boot 3.3.5"/>
  <img src="https://img.shields.io/badge/Security-Spring_Security_6_Custom-0EA5E9?style=flat-square" alt="Spring Security 6"/>
  <img src="https://img.shields.io/badge/i18n-ES_%7C_EN_%7C_PT-0F172A?style=flat-square" alt="i18n ES EN PT"/>
</p>

> **Sistema web clínico multi-rol desarrollado 100% desde cero**, con **4 portales RBAC**, autenticación personalizada en Spring Security 6, generación/previsualización de documentos clínicos en PDF con JasperReports e internacionalización en **3 idiomas (ES / EN / PT)**.

> **Evolución arquitectónica:** Existe una migración posterior desacoplada y dockerizada (React + API REST Spring Boot + PostgreSQL + JWT + Nginx) en [jmolanoo/mi-salud-project](https://github.com/jmolanoo/mi-salud-project).

---

## Alcance Funcional y Métricas Verificadas

- **Autoría:** Ingeniería propia **100% individual desde cero** (base de datos, seguridad, servicios, controladores, vistas e i18n).
- **Superficie verificada:** `7` controladores (`AdminController`, `MedicalStaffController`, `SupportStaffController`, `PatientController`, `AuthController`, `CommonController`, `HomeController`), `7` servicios, `5` entidades JPA (`UserModel`, `RoleModel`, `AppointmentModel`, `OrderModel`, `DocumentModel`) y `5` repositorios Spring Data JPA.
- **4 Portales RBAC diferenciados:**
  - **Administrador:** alta y gestión de personal médico, personal de soporte y solicitudes.
  - **Personal Médico:** agenda diaria, consulta de pacientes, atención clínica, órdenes y carga de resultados PDF.
  - **Personal de Soporte:** gestión de pacientes, autorizaciones y soporte operativo.
  - **Paciente:** agendamiento de citas por tipo u orden médica, historial, autorizaciones y descarga/previsualización de documentos PDF.
- **Internacionalización nativa:** mensajes de interfaz y validación en español, inglés y portugués (`messages_es.properties`, `messages_en.properties`, `messages_pt.properties`).

---

## Arquitectura del Sistema

```mermaid
flowchart LR
  Client["Navegador Web (Thymeleaf + ES/EN/PT)"] --> Filter["CustomAuthenticationFilter"]
  Filter --> Provider["CustomAuthenticationProvider"]
  Provider --> Sec["SecurityConfig (4 Roles RBAC)"]
  Sec --> Ctrls["7 Controladores MVC por Rol"]
  Ctrls --> Svc["7 Servicios de Negocio + Mail + JasperReports"]
  Svc --> Repo["5 Repositorios Spring Data JPA"]
  Repo --> DB[("MySQL 8")]
```

### Flujo de Autenticación Personalizada (Spring Security 6)

```mermaid
sequenceDiagram
  autonumber
  actor U as Usuario
  participant F as CustomAuthenticationFilter
  participant P as CustomAuthenticationProvider
  participant US as AuthService / UserRepository
  participant SC as SecurityContext

  U->>F: POST /login (credenciales)
  F->>P: Construye token y delega authenticate()
  P->>US: Consulta usuario, estado verificado y roles
  US-->>P: UserModel + RoleModel + password hash
  P->>P: Verifica contraseña (BCrypt) y estado de cuenta
  P-->>F: Authentication con GrantedAuthorities
  F->>SC: Establece sesión autenticada y redirige al portal por rol
```

### Modelo de Datos Clínico

```mermaid
erDiagram
  ROLE ||--o{ USER : asigna
  USER ||--o{ APPOINTMENT : agenda_o_atiende
  USER ||--o{ ORDER : solicita
  APPOINTMENT ||--o{ DOCUMENT : adjunta
  ORDER ||--o{ APPOINTMENT : habilita
```

---

## Decisiones de Ingeniería y Trade-offs

| Decisión Técnica | Alternativa Descartada | Justificación | Trade-off Asumido |
| :--- | :--- | :--- | :--- |
| **`CustomAuthenticationFilter` y `Provider` propios** | `UserDetailsService` genérico por defecto | Control fino sobre validaciones previas (cuenta verificada por correo, mensajes localizados y redirección estricta por rol) | Mayor código boilerplate de seguridad respecto al flujo estándar |
| **Monolito MVC con Thymeleaf + `thymeleaf-extras-springsecurity6`** | API REST + SPA en repositorio inicial | Simplifica autorización directa en vistas por rol y entrega integral en servidor | Acoplamiento vista-servidor; resuelto posteriormente en `mi-salud-project` |
| **JasperReports + manejo binario de PDFs** | Generación manual HTML-to-PDF | Plantillas clínicas estructuradas y descarga/previsualización consistente | Mayor consumo de memoria JVM al renderizar reportes complejos |

---

## Estructura del Proyecto

```text
src/main/
├── java/co/usco/demo/
│   ├── config/        # SecurityConfig, CustomAuthenticationFilter/Provider, WebConfig
│   ├── controllers/   # Admin, MedicalStaff, SupportStaff, Patient, Auth, Common, Home
│   ├── models/        # UserModel, RoleModel, AppointmentModel, OrderModel, DocumentModel
│   ├── repositories/  # 5 repositorios Spring Data JPA
│   └── services/      # 7 servicios (Appointment, Auth, Document, Order, User, DataInitializer, Helper)
└── resources/
    ├── templates/     # Vistas Thymeleaf por rol y componentes compartidos
    ├── static/        # CSS, JS e imágenes
    ├── application.properties
    └── messages_{es,en,pt}.properties
```

---

## Quickstart Local

1. **Requisitos previos:** Java 17+, MySQL 8+ y Maven (`./mvnw`).
2. **Base de datos:**
   ```sql
   CREATE DATABASE mi_salud CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
3. **Configuración opcional de correo SMTP** (y revisar `src/main/resources/application.properties`):
   ```bash
   export MAIL_USERNAME="tu_correo@gmail.com"
   export MAIL_PASSWORD="tu_app_password"
   ```
4. **Ejecución:**
   ```bash
   ./mvnw spring-boot:run
   ```
   Disponible en `http://localhost:8080`.

---

## Limitaciones Conocidas y Roadmap

- Ampliar pruebas automatizadas de integración más allá de `DemoApplicationTests` para flujos críticos de citas y filtros de seguridad.
- Externalizar al 100% las credenciales de MySQL vía variables de entorno y añadir `Dockerfile` / `docker-compose.yml` (arquitectura ya materializada en [mi-salud-project](https://github.com/jmolanoo/mi-salud-project)).
