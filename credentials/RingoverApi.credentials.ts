import {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class RingoverApi implements ICredentialType {
	name = 'ringoverApi';
	displayName = 'Ringover API';
	icon = 'file:ringover.svg' as const;
	// Enlace oficial de Ringover
	documentationUrl = 'https://developer.ringover.com/';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'The API key for Ringover.',
		},
	];

	// inyecta el header Authorization con el valor de la clave en los nodos que usen esta credencial
	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '={{$credentials.apiKey}}',
			},
		},
	};

	// Permite testear la conexión desde el UI de n8n
	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://public-api.ringover.com/v2',
			url: '/users',
		},
	};
}
