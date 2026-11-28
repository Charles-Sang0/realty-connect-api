import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

const STATUS_MESSAGES: Record<number, string> = {
  400: 'Invalid request.',
  401: 'Authentication required.',
  403: 'Forbidden.',
  404: 'Resource not found.',
  409: 'Conflict.',
  413: 'Payload too large.',
  500: 'Internal server error.',
};

const DEFAULT_ERRORS: Record<number, string> = {
  400: 'One or more fields are missing or invalid.',
  401: 'A valid access token is missing or expired.',
  403: 'Your role or account does not permit this action.',
  404: 'No resource exists with the requested ID.',
  409: 'The request conflicts with existing data.',
  500: 'The server could not complete the request.',
};

type DriverError = { code?: string; sqlMessage?: string };

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    let statusCode: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let errors: string[] = [];

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') {
        errors = [body];
      } else if (body && typeof body === 'object') {
        const message = (body as { message?: string | string[] }).message;
        if (Array.isArray(message)) {
          errors = message;
        } else if (message) {
          errors = [message];
        }
      }
    } else if (exception instanceof QueryFailedError) {
      const driverError = (exception as QueryFailedError & { driverError?: DriverError }).driverError;
      switch (driverError?.code) {
        case 'ER_DUP_ENTRY':
          statusCode = HttpStatus.CONFLICT;
          errors = ['A record with the same unique value already exists.'];
          break;
        case 'ER_ROW_IS_REFERENCED':
        case 'ER_ROW_IS_REFERENCED_2':
          statusCode = HttpStatus.CONFLICT;
          errors = ['The record is still referenced by other records.'];
          break;
        case 'ER_NO_REFERENCED_ROW':
        case 'ER_NO_REFERENCED_ROW_2':
          statusCode = HttpStatus.BAD_REQUEST;
          errors = ['A referenced record does not exist.'];
          break;
        case 'ER_CHECK_CONSTRAINT_VIOLATED':
          statusCode = HttpStatus.BAD_REQUEST;
          errors = ['A value violates a database constraint.'];
          break;
        default:
          this.logger.error(driverError?.sqlMessage ?? exception.message);
      }
    } else {
      this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    }

    if (errors.length === 0) {
      errors = [DEFAULT_ERRORS[statusCode] ?? DEFAULT_ERRORS[500]];
    }

    response.status(statusCode).json({
      success: false,
      statusCode,
      message: STATUS_MESSAGES[statusCode] ?? 'Request failed.',
      errors,
      timestamp: new Date().toISOString(),
    });
  }
}
