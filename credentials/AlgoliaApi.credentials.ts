import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class AlgoliaApi implements ICredentialType {
	name = 'algoliaApi';

	displayName = 'Algolia API';

	icon: Icon = 'file:../icons/algolia.svg';

	documentationUrl = 'https://www.algolia.com/doc/guides/security/api-keys/';

	properties: INodeProperties[] = [
		{
			displayName: 'Application ID',
			name: 'appId',
			type: 'string',
			default: '',
			required: true,
			description: 'Your Algolia Application ID',
		},
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description: 'Your Algolia API Key (Admin API Key or Search-only API Key)',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				'X-Algolia-Application-Id': '={{$credentials.appId}}',
				'X-Algolia-API-Key': '={{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: '=https://{{$credentials.appId}}-dsn.algolia.net',
			url: '/1/indexes',
			method: 'GET',
		},
	};
}
