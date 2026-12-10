import * as cdk from 'aws-cdk-lib/core';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { InfraStack } from '../lib/infra-stack';

describe('InfraStack', () => {
  const app = new cdk.App();
  const stack = new InfraStack(app, 'TestInfraStack');
  const template = Template.fromStack(stack);

  function logicalIdOf(type: string, properties: Record<string, unknown>): string {
    const ids = Object.keys(template.findResources(type, { Properties: properties }));
    expect(ids).toHaveLength(1);
    return ids[0];
  }

  describe('attachments bucket', () => {
    test('has exactly one bucket with all public access blocked', () => {
      template.resourceCountIs('AWS::S3::Bucket', 1);
      template.hasResourceProperties('AWS::S3::Bucket', {
        PublicAccessBlockConfiguration: {
          BlockPublicAcls: true,
          BlockPublicPolicy: true,
          IgnorePublicAcls: true,
          RestrictPublicBuckets: true,
        },
      });
    });

    test('allows browser PUT and GET from the local web app (CORS)', () => {
      template.hasResourceProperties('AWS::S3::Bucket', {
        CorsConfiguration: {
          CorsRules: [
            {
              AllowedOrigins: ['http://localhost:3000'],
              AllowedMethods: ['PUT', 'GET'],
              AllowedHeaders: ['content-type'],
              ExposedHeaders: ['ETag'],
              MaxAge: 3000,
            },
          ],
        },
      });
    });

    test('bucket policy denies requests without HTTPS', () => {
      template.hasResourceProperties('AWS::S3::BucketPolicy', {
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Effect: 'Deny',
              Action: 's3:*',
              Principal: { AWS: '*' },
              Condition: { Bool: { 'aws:SecureTransport': 'false' } },
            }),
          ]),
        },
      });
    });

    test('bucket and its objects are removed with the stack', () => {
      template.hasResource('AWS::S3::Bucket', {
        DeletionPolicy: 'Delete',
        UpdateReplacePolicy: 'Delete',
      });
      template.resourceCountIs('Custom::S3AutoDeleteObjects', 1);
    });
  });

  test('stores the MongoDB URI placeholder in SSM', () => {
    template.hasResourceProperties('AWS::SSM::Parameter', {
      Name: '/task-tracker/dev/mongodb-uri',
      Type: 'String',
      Value: 'placeholder',
    });
  });

  describe('task events (SNS -> SQS -> DLQ)', () => {
    test('DLQ keeps messages for 14 days', () => {
      template.hasResourceProperties('AWS::SQS::Queue', {
        QueueName: 'task-queue-dlq',
        MessageRetentionPeriod: 14 * 24 * 60 * 60,
      });
    });

    test('queue uses long polling and moves a message to the DLQ after 3 receives', () => {
      const dlqId = logicalIdOf('AWS::SQS::Queue', { QueueName: 'task-queue-dlq' });
      template.hasResourceProperties('AWS::SQS::Queue', {
        QueueName: 'task-events',
        VisibilityTimeout: 30,
        ReceiveMessageWaitTimeSeconds: 20,
        RedrivePolicy: {
          deadLetterTargetArn: { 'Fn::GetAtt': [dlqId, 'Arn'] },
          maxReceiveCount: 3,
        },
      });
    });

    test('both queues are removed with the stack', () => {
      const queues = template.findResources('AWS::SQS::Queue');
      expect(Object.keys(queues)).toHaveLength(2);
      for (const queue of Object.values(queues)) {
        expect(queue.DeletionPolicy).toBe('Delete');
      }
    });

    test('topic delivers raw messages to the queue', () => {
      const topicId = logicalIdOf('AWS::SNS::Topic', { TopicName: 'task-events' });
      const queueId = logicalIdOf('AWS::SQS::Queue', { QueueName: 'task-events' });
      template.resourceCountIs('AWS::SNS::Subscription', 1);
      template.hasResourceProperties('AWS::SNS::Subscription', {
        Protocol: 'sqs',
        RawMessageDelivery: true,
        TopicArn: { Ref: topicId },
        Endpoint: { 'Fn::GetAtt': [queueId, 'Arn'] },
      });
    });

    test('queue policy lets only this topic send messages', () => {
      const topicId = logicalIdOf('AWS::SNS::Topic', { TopicName: 'task-events' });
      const queueId = logicalIdOf('AWS::SQS::Queue', { QueueName: 'task-events' });
      template.hasResourceProperties('AWS::SQS::QueuePolicy', {
        Queues: [{ Ref: queueId }],
        PolicyDocument: {
          Statement: Match.arrayWith([
            Match.objectLike({
              Effect: 'Allow',
              Action: 'sqs:SendMessage',
              Principal: { Service: 'sns.amazonaws.com' },
              Condition: { ArnEquals: { 'aws:SourceArn': { Ref: topicId } } },
            }),
          ]),
        },
      });
    });
  });

  test('exports the values the API needs', () => {
    const bucketId = logicalIdOf('AWS::S3::Bucket', {});
    const topicId = logicalIdOf('AWS::SNS::Topic', { TopicName: 'task-events' });
    const queueId = logicalIdOf('AWS::SQS::Queue', { QueueName: 'task-events' });

    template.hasOutput('BucketName', { Value: { Ref: bucketId } });
    template.hasOutput('BucketArn', { Value: { 'Fn::GetAtt': [bucketId, 'Arn'] } });
    template.hasOutput('ParameterName', {
      Value: { Ref: Match.stringLikeRegexp('^DbUriParameter') },
    });
    template.hasOutput('TaskEventsTopicArn', { Value: { Ref: topicId } });
    template.hasOutput('TaskEventsQueueUrl', { Value: { Ref: queueId } });
  });
});
