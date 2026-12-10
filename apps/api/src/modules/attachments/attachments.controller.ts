import { Body, Controller, Param, Post } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { requestUploadUrlSchema, type RequestUploadUrlInput } from '@task-tracker/shared';
import { CurrentUserParam } from '../auth/current-user.decorator';
import type { CurrentUser } from '../auth/current-user';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { TasksService } from '../tasks/tasks.service';
import { AttachmentsStorage } from './attachments.storage';

const UPLOAD_URL_TTL_SECONDS = 120;

@Controller('tasks/:taskId/attachments')
export class AttachmentsController {
  constructor(
    private readonly tasks: TasksService,
    private readonly storage: AttachmentsStorage,
  ) {}

  @Post('upload-url')
  async createUploadUrl(
    @CurrentUserParam() user: CurrentUser,
    @Param('taskId') taskId: string,
    @Body(new ZodValidationPipe(requestUploadUrlSchema)) body: RequestUploadUrlInput,
  ) {
    await this.tasks.getById(user.id, taskId);
    const key = `users/${user.id}/tasks/${taskId}/${randomUUID()}`;
    const url = await this.storage.createUploadUrl(key, body.contentType, UPLOAD_URL_TTL_SECONDS);
    return { url, key, expiresIn: UPLOAD_URL_TTL_SECONDS };
  }
}
