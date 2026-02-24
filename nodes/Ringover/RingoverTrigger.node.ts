import {
	IWebhookFunctions,
	INodeType,
	INodeTypeDescription,
	IWebhookResponseData,
	IDataObject,
} from 'n8n-workflow';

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
		outputs: ['main'],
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
		],
	};

	async webhook(this: IWebhookFunctions): Promise<IWebhookResponseData> {
		const req = this.getRequestObject();
		
		const events = this.getNodeParameter('events', []) as string[];
		
		const bodyData = req.body as IDataObject;
		
		// If events parameter is not empty, we filter
		if (events.length > 0) {
			const eventName = (bodyData.event || bodyData.type) as string;
			if (eventName && !events.includes(eventName)) {
				// Ignore this webhook if not in the list of filtered events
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
