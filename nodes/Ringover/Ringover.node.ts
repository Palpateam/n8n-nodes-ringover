import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
	NodeConnectionTypes,
	NodeOperationError,
} from 'n8n-workflow';

import { ringoverApiRequest, ringoverApiRequestAllItems } from './GenericFunctions';

import { callFields, callOperations } from './descriptions/CallDescription';
import { smsFields, smsOperations } from './descriptions/SmsDescription';
import { contactFields, contactOperations } from './descriptions/ContactDescription';

function formatRingoverDate(dateValue: string): string {
	return `${dateValue.split('.')[0].replace('Z', '')}+00:00`;
}

export class Ringover implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Ringover',
		name: 'ringover',
		icon: 'file:ringover.svg',
		usableAsTool: true,
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description: 'Interact with Ringover API v2',
		defaults: {
			name: 'Ringover',
		},
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'ringoverApi',
				required: true,
			},
		],
		requestDefaults: {
			baseURL: 'https://public-api.ringover.com/v2',
			headers: {
				Accept: 'application/json',
				'Content-Type': 'application/json',
			},
		},
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Call',
						value: 'call',
					},
					{
						name: 'Contact',
						value: 'contact',
					},
					{
						name: 'SMS',
						value: 'sms',
					},
				],
				default: 'call',
			},

			...callOperations,
			...callFields,

			...smsOperations,
			...smsFields,

			...contactOperations,
			...contactFields,
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		for (let i = 0; i < items.length; i++) {
			try {
				let responseData: unknown;

				if (resource === 'call') {
					if (operation === 'makeCall') {
						const fromNumber = this.getNodeParameter('fromNumber', i) as string;
						const toNumber = this.getNodeParameter('toNumber', i) as string;

						responseData = await ringoverApiRequest.call(this, 'POST', '/callback', {
							from_number: fromNumber,
							to_number: toNumber,
						});
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
						const qs: IDataObject = {};

						if (additionalFields.start_date) {
							qs.start_date = formatRingoverDate(additionalFields.start_date as string);
						}
						if (additionalFields.end_date) {
							qs.end_date = formatRingoverDate(additionalFields.end_date as string);
						}

						responseData = await ringoverApiRequestAllItems.call(
							this,
							'/calls',
							'call_list',
							qs,
							returnAll,
							limit,
							(additionalFields.offset as number) || 0,
						);
					}
				} else if (resource === 'sms') {
					if (operation === 'send') {
						const fromNumber = this.getNodeParameter('fromNumber', i) as string;
						const toNumber = this.getNodeParameter('toNumber', i) as string;
						const content = this.getNodeParameter('content', i) as string;

						responseData = await ringoverApiRequest.call(this, 'POST', '/push/sms', {
							from_number: fromNumber,
							to_number: toNumber,
							content,
						});
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;

						responseData = await ringoverApiRequestAllItems.call(
							this,
							'/push/sms',
							'sms_list',
							{},
							returnAll,
							limit,
							(additionalFields.offset as number) || 0,
						);
					}
				} else if (resource === 'contact') {
					if (operation === 'create') {
						const firstname = this.getNodeParameter('firstname', i) as string;
						const lastname = this.getNodeParameter('lastname', i) as string;
						const email = this.getNodeParameter('email', i) as string;
						const phoneNumbers = this.getNodeParameter('phoneNumbers', i, []) as string[];

						const body: IDataObject = {};
						if (firstname) body.firstname = firstname;
						if (lastname) body.lastname = lastname;
						if (email) body.email = email;
						if (phoneNumbers.length > 0) {
							body.phone_numbers = phoneNumbers;
						}

						responseData = await ringoverApiRequest.call(this, 'POST', '/contacts', body);
					} else if (operation === 'get') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await ringoverApiRequest.call(
							this,
							'GET',
							`/contacts/${encodeURIComponent(contactId)}`,
						);
					} else if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i, {}) as IDataObject;
						const qs: IDataObject = {};

						if (additionalFields.q) {
							qs.q = additionalFields.q;
						}

						responseData = await ringoverApiRequestAllItems.call(
							this,
							'/contacts',
							'contact_list',
							qs,
							returnAll,
							limit,
							(additionalFields.offset as number) || 0,
						);
					} else if (operation === 'update') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						const rawUpdateFields = this.getNodeParameter('updateFields', i) as unknown;

						let parsedFields: IDataObject;
						if (typeof rawUpdateFields === 'string') {
							try {
								parsedFields = JSON.parse(rawUpdateFields) as IDataObject;
							} catch {
								throw new NodeOperationError(
									this.getNode(),
									'Update Fields must be a valid JSON object',
									{ itemIndex: i },
								);
							}
						} else {
							parsedFields = rawUpdateFields as IDataObject;
						}

						if (!parsedFields || typeof parsedFields !== 'object' || Array.isArray(parsedFields)) {
							throw new NodeOperationError(
								this.getNode(),
								'Update Fields must be a JSON object',
								{ itemIndex: i },
							);
						}

						responseData = await ringoverApiRequest.call(
							this,
							'PUT',
							`/contacts/${encodeURIComponent(contactId)}`,
							{ ...parsedFields },
						);
					}
				}

				const normalizedData = (responseData ?? {}) as IDataObject | IDataObject[];
				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(normalizedData),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error instanceof Error ? error.message : String(error),
						},
						pairedItem: {
							item: i,
						},
					});
				} else {
					throw error;
				}
			}
		}

		return [returnData];
	}
}
