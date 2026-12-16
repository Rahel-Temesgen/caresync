import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import type { Response } from 'express';

@Catch(Prisma.PrismaClientKnownRequestError)
export class AdminPrismaExceptionFilter implements ExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse<Response>();
    if (exception.code === 'P2002') {
      const fields = Array.isArray(exception.meta?.target) ? exception.meta.target.join(', ') : '';
      response.status(HttpStatus.CONFLICT).json({ message: fields ? `A school record already uses ${fields}.` : 'A matching school record already exists.' });
      return;
    }
    if (exception.code === 'P2003') {
      response.status(HttpStatus.BAD_REQUEST).json({ message: 'One of the selected school records is no longer available. Refresh the page and try again.' });
      return;
    }
    if (exception.code === 'P2025') {
      response.status(HttpStatus.NOT_FOUND).json({ message: 'The school record could not be found. Refresh the page and try again.' });
      return;
    }
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({ message: 'The school database could not complete this request. Check the backend log for the underlying error.' });
  }
}
