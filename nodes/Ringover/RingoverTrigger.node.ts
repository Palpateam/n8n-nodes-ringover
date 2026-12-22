import {
	IWebhookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookResponseData,
	IDataObject,
	NodeConnectionTypes,
} from 'n8n-workflow';

function constantTimeEquals(a: string, b: string): boolean {
	if (a.length !== b.length) {
		return false;
	}
	let mismatch = 0;
	for (let i = 0; i < a.length; i++) {
		mismatch |= a.charCodeAt(i) ^ b.charCodeAt(i);
	}
	return mismatch === 0;
}

export class RingoverTrigger implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Ringover Trigger',
		name: 'ringoverTrigger',
		icon: 'file:ringover.svg',
		usableAsTool: true,
		group: ['trigger'],
		version: 1,
		description: 'Handle events from Ringover (Webhooks)',
		defaults: {
			name: 'Ringover Trigger',
		},
		inputs: [],
		outputs: [NodeConnectionTypes.Main],
		webhooks: [
			{
				name: 'default',
				httpMethod: 'POST',
				responseMode: 'onReceived',
				path: 'webhook',
			},
		],
		properties: [
			{
				displayName: 'Events',
				name: 'events',
				type: 'multiOptions',
				options: [
					{
						name: 'Call Ended',
						value: 'call_ended',
					},
					{
						name: 'Call Incoming',
						value: 'call_incoming',
					},
					{
						name: 'Call Missed',
						value: 'call_missed',
					},
					{
						name: 'Contact Created',
						value: 'contact_created',
					},
					{
						name: 'Message Received',
						value: 'message_received',
					},
				],
				default: [],
				description: 'Select which events to listen to. Leave empty to listen to all.',
			},
			{
				displayName: 'Webhook Secret',
				name: 'secret',
				type: 'string',
				typeOptions: { password: true },
				default: '',
				description:
					'Optional secret token to validate incoming webhook requests (checked against X-Webhook-Secret or Authorization header)',
			},
		],
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		const secret = this.getNodeParameter('secret', '') as string;

		if (secret) {
			const headerSecret =
				(req.headers['x-webhook-secret'] as string | undefined) ??
				(req.headers['authorization'] as string | undefined) ??
				'';
			const normalizedHeader = headerSecret.replace(/^Bearer\s+/i, '');

			if (!constantTimeEquals(normalizedHeader, secret)) {
				const res = this.getResponseObject();
				res.status(401).json({ error: 'Unauthorized' });
				return {
					noWebhookResponse: true,
				};
			}
		}

		const events = this.getNodeParameter('events', []) as string[];
		const bodyData = (
			req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {}
		) as IDataObject;

		// If events parameter is not empty, we filter
		if (events.length > 0) {
			const eventName = (bodyData.event || bodyData.type) as string | undefined;
			if (!eventName || !events.includes(eventName)) {
				return {
					workflowData: [],
				};
			}
		}

		const executionData = this.helpers.returnJsonArray([bodyData]);

		return {
			workflowData: [executionData],
		};
	}
}
