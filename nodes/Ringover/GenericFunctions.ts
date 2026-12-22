import {
	IExecuteFunctions,
	IHookFunctions,
	ILoadOptionsFunctions,
	IHttpRequestMethods,
	IHttpRequestOptions,
	IDataObject,
	sleep,
} from 'n8n-workflow';

export async function ringoverApiRequest(
	this: IExecuteFunctions | ILoadOptionsFunctions | IHookFunctions,
	method: IHttpRequestMethods,
	resource: string,
	body: IDataObject = {},
	qs: IDataObject = {},
	uri?: string,
	option: IDataObject = {},
): Promise<unknown> {
	let options: IHttpRequestOptions = {
		method,
		qs,
		body,
		url: uri || `https://public-api.ringover.com/v2${resource}`,
		json: true,
	};

	options = Object.assign({}, options, option);

	if (options.body && Object.keys(options.body as object).length === 0) {
		delete options.body;
	}

	return await this.helpers.httpRequestWithAuthentication.call(this, 'ringoverApi', options);
}

function extractResponseArray(response: unknown, propertyName: string): IDataObject[] {
	if (Array.isArray(response)) {
		return response as IDataObject[];
	}
	if (response && typeof response === 'object') {
		const record = response as IDataObject;
		const direct = record[propertyName] ?? record.data;
		if (Array.isArray(direct)) {
			return direct as IDataObject[];
		}
		const firstArray = Object.values(record).find((v) => Array.isArray(v));
		if (Array.isArray(firstArray)) {
			return firstArray as IDataObject[];
		}
	}
	return [];
}

export async function ringoverApiRequestAllItems(
	this: IExecuteFunctions,
	resource: string,
	propertyName: string,
	qs: IDataObject = {},
	returnAll = false,
	limit = 50,
	initialOffset = 0,
): Promise<IDataObject[]> {
	const pageSize = 100;

	if (!returnAll && limit <= pageSize) {
		const query: IDataObject = {
			...qs,
			limit_count: limit,
		};
		if (initialOffset > 0) {
			query.limit_offset = initialOffset;
		}
		const response = await ringoverApiRequest.call(this, 'GET', resource, {}, query);
		return extractResponseArray(response, propertyName);
	}

	const results: IDataObject[] = [];
	let offset = returnAll ? 0 : initialOffset;
	let remaining = returnAll ? Infinity : limit;

	while (remaining > 0) {
		const count = returnAll ? pageSize : Math.min(remaining, pageSize);
		const query: IDataObject = {
			...qs,
			limit_count: count,
			limit_offset: offset,
		};

		const response = await ringoverApiRequest.call(this, 'GET', resource, {}, query);
		const responseArray = extractResponseArray(response, propertyName);

		if (responseArray.length === 0) {
			break;
		}

		results.push(...responseArray);

		if (responseArray.length < count || (!returnAll && results.length >= limit)) {
			break;
		}

		offset += responseArray.length;
		if (!returnAll) {
			remaining -= responseArray.length;
		}

		// Rate-limit protection between paginated requests
		await sleep(550);
	}

	return returnAll ? results : results.slice(0, limit);
}
