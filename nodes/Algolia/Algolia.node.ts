import type {
	IDataObject,
	IExecuteFunctions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
} from 'n8n-workflow';

export class Algolia implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Algolia',
		name: 'algolia',
		icon: 'file:../../icons/algolia.svg',
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"]}}',
		description: 'Interact with Algolia API',
		defaults: {
			name: 'Algolia',
		},
		usableAsTool: true,
		inputs: ['main'],
		outputs: ['main'],
		credentials: [
			{
				name: 'algoliaApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Search',
						value: 'search',
						description: 'Search for records in an index',
						action: 'Search for records',
					},
				],
				default: 'search',
			},
			// Search operation fields
			{
				displayName: 'Index Name',
				name: 'indexName',
				type: 'string',
				displayOptions: {
					show: {
						operation: ['search'],
					},
				},
				default: '',
				required: true,
				description: 'The name of the index to search in',
			},
			{
				displayName: 'Query',
				name: 'query',
				type: 'string',
				displayOptions: {
					show: {
						operation: ['search'],
					},
				},
				default: '',
				description: 'The search query string',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: {
						operation: ['search'],
					},
				},
				options: [
					{
						displayName: 'Hits Per Page',
						name: 'hitsPerPage',
						type: 'number',
						default: 20,
						description: 'Number of hits per page',
					},
					{
						displayName: 'Page',
						name: 'page',
						type: 'number',
						default: 0,
						description: 'Page number (zero-based)',
					},
					{
						displayName: 'Attributes to Retrieve',
						name: 'attributesToRetrieve',
						type: 'string',
						default: '',
						placeholder: 'attribute1,attribute2',
						description: 'Comma-separated list of attributes to retrieve',
					},
					{
						displayName: 'Filters',
						name: 'filters',
						type: 'string',
						default: '',
						description: 'Filter expression to filter the search results',
					},
				],
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];

		// Get credentials
		const credentials = await this.getCredentials('algoliaApi');
		const appId = credentials.appId as string;
		const apiKey = credentials.apiKey as string;

		for (let i = 0; i < items.length; i++) {
			try {
				const operation = this.getNodeParameter('operation', i) as string;

				if (operation === 'search') {
					const indexName = this.getNodeParameter('indexName', i) as string;
					const query = this.getNodeParameter('query', i) as string;
					const additionalFields = this.getNodeParameter('additionalFields', i) as {
						hitsPerPage?: number;
						page?: number;
						attributesToRetrieve?: string;
						filters?: string;
					};

					// Build search parameters
					const searchParams: {
						query: string;
						hitsPerPage?: number;
						page?: number;
						attributesToRetrieve?: string[];
						filters?: string;
					} = {
						query,
					};

					if (additionalFields.hitsPerPage !== undefined) {
						searchParams.hitsPerPage = additionalFields.hitsPerPage;
					}

					if (additionalFields.page !== undefined) {
						searchParams.page = additionalFields.page;
					}

					if (additionalFields.attributesToRetrieve) {
						searchParams.attributesToRetrieve = additionalFields.attributesToRetrieve
							.split(',')
							.map((attr) => attr.trim());
					}

					if (additionalFields.filters) {
						searchParams.filters = additionalFields.filters;
					}

					// Perform search using Algolia REST API
					const url = `https://${appId}-dsn.algolia.net/1/indexes/${indexName}/query`;

					const response = await this.helpers.httpRequest({
						method: 'POST',
						url,
						headers: {
							'X-Algolia-Application-Id': appId,
							'X-Algolia-API-Key': apiKey,
							'Content-Type': 'application/json',
						},
						body: searchParams,
						json: true,
					});

					// Add results to return data
					if (response.hits && Array.isArray(response.hits)) {
						response.hits.forEach((hit: IDataObject) => {
							returnData.push({
								json: hit,
								pairedItem: i,
							});
						});
					}
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: {
							error: error.message,
						},
						pairedItem: i,
					});
					continue;
				}
				throw error;
			}
		}

		return [returnData];
	}
}
