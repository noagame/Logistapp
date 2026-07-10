# 📘 Guía Práctica de Desarrollo: Full Stack, Ciberseguridad y Derechos ARCOP (Ley 21.719 Chile)

¡Bienvenido a tu guía de aprendizaje! Este documento ha sido diseñado para que construyas, paso a paso, un sistema seguro y moderno utilizando buenas prácticas de la industria en **Ciberseguridad, Desarrollo de APIs, UI/UX Móvil (React Native)** y **Redes en Docker**.

---

## 🗺️ Mapa de Ruta del Aprendizaje

```mermaid
graph TD
    A[Fase 1: Fundamentos de Ciberseguridad y Redes] --> B[Fase 2: Diseño de API Segura y Auth]
    B --> C[Fase 3: Implementación de Derechos ARCOP - Ley 21.719]
    C --> D[Fase 4: Integración Móvil y UI/UX]
```

---

## 🔒 Fase 1: Redes Docker y Conectividad Móvil Segura

Para que un emulador móvil en tu PC o un dispositivo físico real en tu red local puedan consumir tu API de manera segura, debes entender cómo Docker expone los puertos y cómo viaja la información.

### 1. El Dilema de `localhost`
*   **En Emuladores Android:** `localhost` o `127.0.0.1` apunta al propio emulador, **no** a tu PC de desarrollo. Para acceder a tu API de Docker desde el emulador Android, debes usar la IP de puente especial: `10.0.2.2:5000`.
*   **En Emuladores iOS:** `localhost:5000` funciona directamente ya que comparte el loopback del sistema anfitrión.
*   **En Dispositivos Reales (mismo WiFi):** Debes usar la IP local de tu ordenador (ej. `192.168.1.45:5000`).

### 2. Configuración de Escucha Segura
En tu archivo `server.js`, hemos configurado la API para escuchar en `0.0.0.0`:
```javascript
app.listen(PORT, '0.0.0.0', () => { ... });
```
> **💡 Concepto de Ciberseguridad:** Escuchar en `0.0.0.0` permite conexiones desde interfaces externas. En producción, esto debe estar protegido detrás de un **Proxy Inverso** (como Nginx o Traefik) configurado con HTTPS (TLS 1.3), permitiendo que la API solo escuche de forma interna en localhost o dentro de la red privada de Docker.

### 3. Configuración para Pruebas con Teléfono Real
Para conectar tu teléfono físico por WiFi:
1.  Obtén tu IP local (en Linux: `ip a` o `hostname -I`).
2.  Asegúrate de que tu ordenador y tu móvil estén en la **misma red WiFi**.
3.  Configura el cortafuegos (Firewall) de tu PC para permitir tráfico entrante en el puerto `5000`:
    ```bash
    sudo ufw allow 5000/tcp
    ```
4.  Consume tu API usando `http://<TU_IP_LOCAL>:5000/health`.

---

## 🔑 Fase 2: Autenticación Segura (Login y Registro)

La autenticación es la puerta de entrada de tu sistema. Debe diseñarse con un enfoque defensivo (*Defense in Depth*).

```
   REGISTRO:  [Password Plana] ──► (Bcrypt + Salt) ──► [Password Hasheada] ──► Guardar en BD
   LOGIN:     [Password Plana] ──► Comparar Hash de BD ──► Generar JWT ──► Retornar JWT
```

### Ejercicios Prácticos para Implementar:

#### A. Registro de Usuario (`POST /api/auth/register`)
1.  **Validación de Entrada:** No confíes en lo que envía el cliente. Utiliza librerías como `express-validator` o `zod` para verificar que el email sea válido y que la contraseña sea robusta (mínimo 12 caracteres, mayúsculas, minúsculas, números y caracteres especiales).
2.  **Hasing con Salt de Alta Densidad:** Nunca guardes contraseñas en texto plano. Usa `bcrypt` con un factor de costo (*work factor*) de `12` para ralentizar ataques de fuerza bruta.
3.  **Prevención de Enumeración de Usuarios:** Si un email ya está registrado, responde con un mensaje genérico como *"Error al procesar la solicitud"* en lugar de *"El correo ya está registrado"*, para evitar que atacantes descubran qué correos tienen cuentas activas.

#### B. Inicio de Sesión (`POST /api/auth/login`)
1.  **Validación de Credenciales:** Compara la contraseña enviada con el hash guardado usando `await bcrypt.compare(password, user.passwordHash)`.
2.  **Generación de JSON Web Tokens (JWT):**
    *   Firma el token usando `jsonwebtoken` con un algoritmo asimétrico o simétrico fuerte (`HS256`).
    *   No guardes datos sensibles (como la contraseña) en el payload del JWT.
    *   Establece una expiración corta (ej. `15m` o `1h`).
3.  **Rate Limiting (Mitigación de Fuerza Bruta):** Implementa `express-rate-limit` para bloquear IPs que realicen más de 5 intentos fallidos de inicio de sesión por minuto.

---

## 🇨🇱 Fase 3: Ley 21.719 de Chile y Derechos ARCOP

La **Ley 21.719** regula la protección de datos personales en Chile, homologando el estándar chileno al Reglamento General de Protección de Datos (GDPR) de la Unión Europea. Los derechos **ARCOP** son:
*   **A**cceso: Saber qué datos tienes de ellos.
*   **R**ectificación: Corregir datos inexactos.
*   **C**ancelación (Derecho al Olvido): Borrado definitivo y seguro de sus datos.
*   **O**posición: Negarse a ciertos tratamientos de datos.
*   **P**ortabilidad: Obtener una copia de sus datos en formato estructurado.

### El Desafío del "Derecho al Olvido" (Cancelación Definitiva)

En desarrollo convencional se suele utilizar el "borrado lógico" (`deleted_at` o Soft Delete) para mantener la integridad referencial. Sin embargo, **bajo la Ley 21.719, el usuario tiene derecho a exigir la eliminación irreversible de sus datos**.

#### Estrategias de Implementación Segura:

```
Método 1: Hard Delete (Borrado Físico)
[Usuario] ──► DELETE /api/arcop/forget ──► Eliminar registros de la BD definitivamente (ON DELETE CASCADE)

Método 2: Anonimización Irreversible (Recomendado para analítica)
[Usuario] ──► [ID: 104, Nombre: "Fabian"] ──► Reemplazar por ──► [ID: 104, Nombre: "ANÓNIMO_X", Email: "deleted_104@deleted.com"]
```

#### Ejercicio Práctico: Implementar `DELETE /api/arcop/forget`
Diseña este endpoint aplicando las siguientes capas de seguridad:

1.  **Autenticación de Doble Factor / Confirmación de Contraseña:** Para evitar borrados accidentales o secuestros de sesión, exige al usuario enviar su contraseña actual en el cuerpo del request:
    ```json
    {
      "password": "mi_password_segura"
    }
    ```
2.  **Integridad Referencial Responsable:** Si el usuario tiene registros vinculados (por ejemplo, transacciones financieras o auditorías que legalmente debas mantener), debes **anonimizar** los datos personales del usuario (nombre, email, teléfono) en lugar de eliminarlos físicamente si la ley de retención de datos fiscales lo requiere.
3.  **Auditoría sin Datos Sensibles:** Deja registro en tus logs de que "El usuario con ID X ha ejercido su Derecho al Olvido", pero asegúrate de no almacenar el nombre o el email en el log de auditoría una vez borrado.

---

## 📱 Fase 4: Integración en React Native y UI/UX Móvil

Para conectar tu aplicación móvil, debes diseñar una interfaz de usuario intuitiva que simplifique conceptos complejos de seguridad para el usuario final.

### 1. Diseño de UI/UX para Derechos ARCOP
*   **Transparencia:** Crea una sección en la configuración del perfil llamada **"Gestión de Privacidad (Derechos ARCOP)"**.
*   **Patrones de Confirmación Claros:** El borrado definitivo debe requerir:
    *   Ingreso manual de la palabra "ELIMINAR" o la contraseña.
    *   Un cuadro de diálogo claro indicando las consecuencias irreversibles.
    *   Un indicador visual rojo (color de alerta).

```
┌────────────────────────────────────────┐
│         ¿Eliminar tu cuenta?           │
├────────────────────────────────────────┤
│ Esta acción es irreversible. Perderás  │
│ todos tus datos según la Ley 21.719.   │
│                                        │
│ Para confirmar, escribe tu contraseña: │
│ [ **************** ]                   │
│                                        │
│  [ Cancelar ]    [ ELIMINAR CUENTA ]   │
└────────────────────────────────────────┘
```

### 2. Almacenamiento Seguro en el Dispositivo
*   **Nunca** guardes el JWT en `AsyncStorage` de texto plano. Es vulnerable a ataques de inyección de código de terceros.
*   **Práctica Recomendada:** Usa soluciones de almacenamiento seguro del hardware:
    *   En iOS: **Keychain**.
    *   En Android: **Keystore** (utilizando librerías como `expo-secure-store` o `react-native-keychain`).

---

## 🛠️ Tu Reto de Desarrollo (Práctica Autónoma)

Ahora te toca a ti poner las manos en el código. Sigue estos pasos usando el stack de Docker que acabamos de levantar:

1.  **Crea las rutas en Express:** Abre `backend/server.js` y diseña las firmas de las rutas:
    *   `POST /api/auth/register`
    *   `POST /api/auth/login`
    *   `DELETE /api/arcop/forget`
2.  **Prueba desde Postman, Insomnia o Thunder Client:** Intenta consumir los endpoints usando la IP de tu Docker.
3.  **Inspecciona la Base de Datos:** Entra al contenedor de PostgreSQL para comprobar que se creen las tablas y se borren los datos cuando ejecutes el borrado:
    ```bash
    docker-compose exec db psql -U admin -d mydatabase
    ```

¡La seguridad no es una característica, es un proceso continuo! Ve implementando cada fase a tu ritmo y hazme saber tus dudas.
