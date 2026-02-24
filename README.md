# n8n-nodes-ringover

Este es un paquete de nodos para [n8n](https://n8n.io) que permite interactuar con la API de Ringover v2.

Ringover es una solución de telefonía IP para empresas. Con estos nodos puedes automatizar la gestión de tus llamadas, mensajes SMS y contactos directamente desde tus flujos de trabajo en n8n.

## Características

- **Llamadas**: Realizar llamadas (callback) y obtener el historial detallado de llamadas.
- **SMS**: Enviar mensajes SMS y consultar el historial de mensajes enviados.
- **Contactos**: Crear, consultar y listar todos tus contactos de Ringover.
- **Paginación Automática**: Soporte para la opción "Return All" y límites superiores a 100 resultados, manejando automáticamente la paginación de la API.
- **Filtros de Fecha**: Búsqueda avanzada por rangos de fecha compatibles con el selector de n8n.

## Requisitos

- Una cuenta de [Ringover](https://www.ringover.com/).
- Una API Key generada desde el panel de administración de Ringover con los permisos adecuados (Calls READ/WRITE, SMS READ/WRITE, Contacts READ/WRITE).

## Instalación

Para instalar este nodo en tu instancia de n8n:

1. Ve a **Settings > Community Nodes**.
2. Haz clic en **Install a new node**.
3. Introduce el nombre del paquete: `n8n-nodes-ringover`.
4. Acepta los términos y haz clic en **Install**.

## Operaciones Disponibles

### Call (Llamadas)

- **Get Many**: Obtiene el historial de llamadas con soporte para filtros de fecha y paginación.
- **Make Call**: Inicia una llamada entre dos números (callback).

### SMS

- **Get Many**: Obtiene el historial de SMS enviados.
- **Send**: Envía un nuevo mensaje SMS.

### Contact (Contactos)

- **Get Many**: Lista todos los contactos.
- **Get**: Obtiene la información detallada de un contacto específico por ID.
- **Create**: Crea un nuevo contacto con nombre, apellidos, email y teléfonos.

## Configuración de Credenciales

Para configurar la conexión:

1. Crea una nueva credencial de tipo **Ringover API**.
2. Introduce tu **API Key** obtenida en el panel de Ringover.

## Licencia

[MIT](LICENSE.md)
