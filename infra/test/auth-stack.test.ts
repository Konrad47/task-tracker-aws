import * as cdk from 'aws-cdk-lib/core';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { AuthStack } from '../lib/auth-stack';

describe('AuthStack', () => {
  const app = new cdk.App();
  const stack = new AuthStack(app, 'TestAuthStack');
  const template = Template.fromStack(stack);

  test('has exactly one User Pool with email login', () => {
    template.resourceCountIs('AWS::Cognito::UserPool', 1);
    template.hasResourceProperties('AWS::Cognito::UserPool', {
      UsernameAttributes: ['email'],
      AdminCreateUserConfig: { AllowAdminCreateUserOnly: true },
    });
  });

  test('User Pool is destroyed after stack deletion', () => {
    template.hasResource('AWS::Cognito::UserPool', {
      DeletionPolicy: 'Delete',
    });
  });

  test('browser client does not have a secret', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      GenerateSecret: false,
    });
  });

  test('has exactly one client with SRP and password auth flows', () => {
    template.resourceCountIs('AWS::Cognito::UserPoolClient', 1);
    const [client] = Object.values(
      template.findResources('AWS::Cognito::UserPoolClient'),
    );
    expect([...client.Properties.ExplicitAuthFlows].sort()).toEqual(
      [
        'ALLOW_REFRESH_TOKEN_AUTH',
        'ALLOW_USER_PASSWORD_AUTH',
        'ALLOW_USER_SRP_AUTH',
      ].sort(),
    );
  });

  test('client uses the authorization code grant with openid and email scopes', () => {
    template.hasResourceProperties('AWS::Cognito::UserPoolClient', {
      AllowedOAuthFlowsUserPoolClient: true,
      AllowedOAuthFlows: ['code'],
      AllowedOAuthScopes: Match.arrayWith(['openid', 'email']),
      CallbackURLs: ['http://localhost:3000/'],
      LogoutURLs: ['http://localhost:3000/'],
    });
  });

  test('client does not allow implicit or client credentials grants', () => {
    const clients = template.findResources('AWS::Cognito::UserPoolClient');
    for (const client of Object.values(clients)) {
      expect(client.Properties.AllowedOAuthFlows).not.toContain('implicit');
      expect(client.Properties.AllowedOAuthFlows).not.toContain(
        'client_credentials',
      );
    }
  });

  test('has a Cognito hosted domain attached to the User Pool', () => {
    template.resourceCountIs('AWS::Cognito::UserPoolDomain', 1);
    template.hasResourceProperties('AWS::Cognito::UserPoolDomain', {
      Domain: 'task-tracker-konrad',
      UserPoolId: { Ref: Match.stringLikeRegexp('^UserPool') },
    });
  });

  test('exports the values the web app needs', () => {
    template.hasOutput('UserPoolId', {
      Value: { Ref: Match.stringLikeRegexp('^UserPool') },
    });
    template.hasOutput('UserPoolClientId', {
      Value: { Ref: Match.stringLikeRegexp('^UserPoolWebClient') },
    });
    template.hasOutput('UserPoolProviderName', {
      Value: {
        'Fn::GetAtt': [Match.stringLikeRegexp('^UserPool'), 'ProviderName'],
      },
    });
    template.hasOutput('CognitoDomain', {
      Value: Match.objectLike({ 'Fn::Join': Match.anyValue() }),
    });
  });
});
