import {
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	IDataObject,
} from 'n8n-workflow';

import { ringoverApiRequest } from './GenericFunctions';

import { callFields, callOperations } from './descriptions/CallDescription';
import { smsFields, smsOperations } from './descriptions/SmsDescription';
import { contactFields, contactOperations } from './descriptions/ContactDescription';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const setTimeout: (fn: (...args: any[]) => void, ms: number) => any;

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
		inputs: ['main'],
		outputs: ['main'],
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
				let responseData;

				if (resource === 'call') {
					if (operation === 'makeCall') {
						const fromNumber = this.getNodeParameter('fromNumber', i) as string;
						const toNumber = this.getNodeParameter('toNumber', i) as string;

						const body: IDataObject = {
							from_number: fromNumber,
							to_number: toNumber,
						};

						responseData = await ringoverApiRequest.call(this, 'POST', '/callback', body);
					}
					if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = {};

						if (additionalFields.start_date) {
							qs.start_date = (additionalFields.start_date as string).split('.')[0].replace('Z', '') + '+00:00';
						}
						if (additionalFields.end_date) {
							qs.end_date = (additionalFields.end_date as string).split('.')[0].replace('Z', '') + '+00:00';
						}

						if (returnAll) {
							const results: IDataObject[] = [];
							let offset = 0;
							const pageSize = 100;
							let response: IDataObject | IDataObject[];
							/* eslint-disable-next-line no-constant-condition */
							while (true) {
								qs.limit_count = pageSize;
								qs.limit_offset = offset;
								response = (await ringoverApiRequest.call(this, 'GET', '/calls', {}, qs)) as IDataObject | IDataObject[];

								let responseArray: IDataObject[] = [];
								if (Array.isArray(response)) {
									responseArray = response;
								} else if (response && typeof response === 'object') {
									responseArray = (response.call_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
								}

								results.push(...responseArray);
								if (responseArray.length < pageSize) break;
								offset += responseArray.length;
								await new Promise(resolve => setTimeout(resolve, 550));
							}
							responseData = results;
						} else {
							if (limit <= 100) {
								qs.limit_count = limit;
								if (additionalFields.offset) qs.limit_offset = additionalFields.offset;
								responseData = await ringoverApiRequest.call(this, 'GET', '/calls', {}, qs);

								if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
									responseData = (responseData as IDataObject).call_list || (responseData as IDataObject).data || Object.values(responseData as IDataObject).find(v => Array.isArray(v)) || responseData;
								}
							} else {
								const results: IDataObject[] = [];
								let offset = (additionalFields.offset as number) || 0;
								let remaining = limit;
								/* eslint-disable-next-line no-constant-condition */
								while (remaining > 0) {
									qs.limit_count = Math.min(remaining, 100);
									qs.limit_offset = offset;
									const response = (await ringoverApiRequest.call(this, 'GET', '/calls', {}, qs)) as IDataObject | IDataObject[];

									let responseArray: IDataObject[] = [];
									if (Array.isArray(response)) {
										responseArray = response;
									} else if (response && typeof response === 'object') {
										responseArray = (response.call_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
									}

									results.push(...responseArray);
									if (responseArray.length < qs.limit_count || results.length >= limit) break;
									offset += responseArray.length;
									remaining -= responseArray.length;
									await new Promise(resolve => setTimeout(resolve, 550));
								}
								responseData = results;
							}
						}
					}
				}

				if (resource === 'sms') {
					if (operation === 'send') {
						const fromNumber = this.getNodeParameter('fromNumber', i) as string;
						const toNumber = this.getNodeParameter('toNumber', i) as string;
						const content = this.getNodeParameter('content', i) as string;

						const body: IDataObject = {
							from_number: fromNumber,
							to_number: toNumber,
							content,
						};

						responseData = await ringoverApiRequest.call(this, 'POST', '/push/sms', body);
					}
					if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = {};

						if (returnAll) {
							const results: IDataObject[] = [];
							let offset = 0;
							const pageSize = 100;
							let response: IDataObject | IDataObject[];
							/* eslint-disable-next-line no-constant-condition */
							while (true) {
								qs.limit_count = pageSize;
								qs.limit_offset = offset;
								response = (await ringoverApiRequest.call(this, 'GET', '/push/sms', {}, qs)) as IDataObject | IDataObject[];

								let responseArray: IDataObject[] = [];
								if (Array.isArray(response)) {
									responseArray = response;
								} else if (response && typeof response === 'object') {
									responseArray = (response.sms_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
								}

								results.push(...responseArray);
								if (responseArray.length < pageSize) break;
								offset += responseArray.length;
								await new Promise(resolve => setTimeout(resolve, 550));
							}
							responseData = results;
						} else {
							if (limit <= 100) {
								qs.limit_count = limit;
								if (additionalFields.offset) qs.limit_offset = additionalFields.offset;
								responseData = await ringoverApiRequest.call(this, 'GET', '/push/sms', {}, qs);
								if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
									responseData = (responseData as IDataObject).sms_list || (responseData as IDataObject).data || Object.values(responseData as IDataObject).find(v => Array.isArray(v)) || responseData;
								}
							} else {
								const results: IDataObject[] = [];
								let offset = (additionalFields.offset as number) || 0;
								let remaining = limit;
								/* eslint-disable-next-line no-constant-condition */
								while (remaining > 0) {
									qs.limit_count = Math.min(remaining, 100);
									qs.limit_offset = offset;
									const response = (await ringoverApiRequest.call(this, 'GET', '/push/sms', {}, qs)) as IDataObject | IDataObject[];

									let responseArray: IDataObject[] = [];
									if (Array.isArray(response)) {
										responseArray = response;
									} else if (response && typeof response === 'object') {
										responseArray = (response.sms_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
									}

									results.push(...responseArray);
									if (responseArray.length < qs.limit_count || results.length >= limit) break;
									offset += responseArray.length;
									remaining -= responseArray.length;
									await new Promise(resolve => setTimeout(resolve, 550));
								}
								responseData = results;
							}
						}
					}
				}

				if (resource === 'contact') {
					if (operation === 'create') {
						const firstname = this.getNodeParameter('firstname', i) as string;
						const lastname = this.getNodeParameter('lastname', i) as string;
						const email = this.getNodeParameter('email', i) as string;
						
						const body: IDataObject = {};
						if (firstname) body.firstname = firstname;
						if (lastname) body.lastname = lastname;
						if (email) body.email = email;

						const phoneNumbers = this.getNodeParameter('phoneNumbers', i, []) as string[];
						if (phoneNumbers && phoneNumbers.length > 0) {
							body.phone_numbers = phoneNumbers;
						}

						responseData = await ringoverApiRequest.call(this, 'POST', '/contacts', body);
					}
					if (operation === 'get') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						responseData = await ringoverApiRequest.call(this, 'GET', `/contacts/${contactId}`);
					}
					if (operation === 'getAll') {
						const returnAll = this.getNodeParameter('returnAll', i) as boolean;
						const limit = this.getNodeParameter('limit', i, 50) as number;
						const additionalFields = this.getNodeParameter('additionalFields', i) as IDataObject;
						const qs: IDataObject = {};

						if (additionalFields.q) qs.q = additionalFields.q;

						if (returnAll) {
							const results: IDataObject[] = [];
							let offset = 0;
							const pageSize = 100;
							let response: IDataObject | IDataObject[];
							/* eslint-disable-next-line no-constant-condition */
							while (true) {
								qs.limit_count = pageSize;
								qs.limit_offset = offset;
								response = (await ringoverApiRequest.call(this, 'GET', '/contacts', {}, qs)) as IDataObject | IDataObject[];

								let responseArray: IDataObject[] = [];
								if (Array.isArray(response)) {
									responseArray = response;
								} else if (response && typeof response === 'object') {
									responseArray = (response.contact_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
								}

								results.push(...responseArray);
								if (responseArray.length < pageSize) break;
								offset += responseArray.length;
								await new Promise(resolve => setTimeout(resolve, 550));
							}
							responseData = results;
						} else {
							if (limit <= 100) {
								qs.limit_count = limit;
								if (additionalFields.offset) qs.limit_offset = additionalFields.offset;
								responseData = await ringoverApiRequest.call(this, 'GET', '/contacts', {}, qs);
								if (responseData && typeof responseData === 'object' && !Array.isArray(responseData)) {
									responseData = (responseData as IDataObject).contact_list || (responseData as IDataObject).data || Object.values(responseData as IDataObject).find(v => Array.isArray(v)) || responseData;
								}
							} else {
								const results: IDataObject[] = [];
								let offset = (additionalFields.offset as number) || 0;
								let remaining = limit;
								/* eslint-disable-next-line no-constant-condition */
								while (remaining > 0) {
									qs.limit_count = Math.min(remaining, 100);
									qs.limit_offset = offset;
									const response = (await ringoverApiRequest.call(this, 'GET', '/contacts', {}, qs)) as IDataObject | IDataObject[];

									let responseArray: IDataObject[] = [];
									if (Array.isArray(response)) {
										responseArray = response;
									} else if (response && typeof response === 'object') {
										responseArray = (response.contact_list as IDataObject[]) || (response.data as IDataObject[]) || (Object.values(response).find(v => Array.isArray(v)) as IDataObject[]) || [];
									}

									results.push(...responseArray);
									if (responseArray.length < qs.limit_count || results.length >= limit) break;
									offset += responseArray.length;
									remaining -= responseArray.length;
									await new Promise(resolve => setTimeout(resolve, 550));
								}
								responseData = results;
							}
						}
					}
					if (operation === 'update') {
						const contactId = this.getNodeParameter('contactId', i) as string;
						const updateFields = this.getNodeParameter('updateFields', i) as IDataObject;
						
						const body = { ...updateFields };
						responseData = await ringoverApiRequest.call(this, 'PUT', `/contacts/${contactId}`, body);
					}
				}

				const executionData = this.helpers.constructExecutionMetaData(
					this.helpers.returnJsonArray(responseData as IDataObject[]),
					{ itemData: { item: i } },
				);
				returnData.push(...executionData);

			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message,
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
