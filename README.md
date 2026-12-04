# Punta Canada Motors — Sitio Web Oficial (`puntacanadamotors.com`)

Plataforma comercial de **Punta Canada Motors**, especializada en la localización, verificación e importación directa de motores, transmisiones y piezas automotrices desde Canadá hacia Punta Cana y toda la República Dominicana.

---

## Paquete listo para GoDaddy Web Hosting (Apache + PHP)

- **Carpeta compilada:** `Punta_Canada_Motors_GoDaddy_Produccion`
- **Archivo ZIP listo para subir a `/public_html`:** `Punta_Canada_Motors_GoDaddy_Produccion.zip`

### Pasos de publicación y configuración obligatoria en GoDaddy

1. **Subir y extraer el ZIP en `/public_html`:**
   - Ingrese a **GoDaddy → Mis Productos → Web Hosting → cPanel → Administrador de archivos**.
   - Abra `/public_html`, cargue `Punta_Canada_Motors_GoDaddy_Produccion.zip`, extráigalo allí mismo y elimine el archivo `.zip` una vez extraído.
   - En *Configuración* (arriba a la derecha del Administrador de archivos), active **"Mostrar archivos ocultos (dotfiles)"** para verificar que `.htaccess` esté en `/public_html`.

2. **Configurar su contraseña privada de `/admin` y correo SMTP (`api/config.php`):**
   - Abra `/public_html/api/config.php` con **Editar (Edit)**.
   - En `'admin_password'`, reemplace `'CAMBIAR_CLAVE_EN_GODADDY'` por su contraseña privada segura (mínimo 10 caracteres). Mientras conserve el texto inicial, el acceso a `/admin` permanece deshabilitado por seguridad.
   - En el bloque `'smtp'`, cambie `'enabled' => true`, verifique el `host`/`port` según su servicio de correo en GoDaddy (cPanel local, Workspace o Microsoft 365) y escriba la contraseña real de `info@puntacanadamotors.com`.

3. **Dar permiso de escritura a `data/`:**
   - Verifique que la carpeta `/public_html/data` tenga permisos **`755`** (clic derecho → *Change Permissions*), de modo que PHP pueda guardar `inventario.json`, `demanda.jsonl`, `solicitudes.jsonl` y `data/respaldos/`.
   - Solo `data/inventario.json` es público; los archivos `.jsonl`, respaldos y `api/config.php` están bloqueados desde la web por `.htaccess`.

4. **Subir fotografías individuales de piezas (`images/piezas/`):**
   - La carpeta `/public_html/images/piezas/` ya viene creada.
   - Para mostrar la foto real de una pieza del catálogo (por ejemplo `PRG-306596`), suba su imagen con el nombre exacto **`PRG-306596.jpg`** dentro de `/public_html/images/piezas/`. Si una pieza aún no tiene foto propia, el sitio muestra automáticamente `images/pieza-default.jpg`.
   - Consulte `GUIA-IMAGENES.txt` (incluido en el paquete) para ver los nombres y tamaños recomendados de todas las fotografías reemplazables.

5. **Activar SPF y DKIM del dominio y probar el formulario:**
   - En el panel DNS de `puntacanadamotors.com` en GoDaddy, verifique que estén activos los registros **SPF** y **DKIM** de su servicio de correo para que los mensajes automáticos desde `info@puntacanadamotors.com` no lleguen a Spam.
   - Abra `https://puntacanadamotors.com/contacto`, envíe una solicitud de prueba usando un correo personal (ej. Gmail) y confirme que:
     - Se muestra en pantalla el código `PCM-AAAAMMDD-XXXX`.
     - Llega el aviso a `info@puntacanadamotors.com`.
     - Llega el correo automático de confirmación al Gmail del cliente.

---

## Desarrollo local en Visual Studio Code

Requisitos: **Node.js 22+**.

1. Para probar `/admin` localmente, defina su clave temporal en la variable de entorno `PCM_ADMIN_PASSWORD` o edite localmente `public/api/config.php` antes de iniciar el servidor.
2. Ejecute:

```powershell
npm.cmd install
npm.cmd run dev
```

Compilación de producción:

```powershell
npm.cmd run build
```
