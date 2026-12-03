import { randomBytes } from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';

@Injectable()
export class ReservationsService {
  constructor(private readonly prisma: PrismaService) {}

  private generatePickupCode(): string {
    return randomBytes(3).toString('hex').toUpperCase();
  }

  async create(dto: CreateReservationDto) {
    const recipient = await this.prisma.user.findUnique({
      where: { id: dto.recipientId },
    });

    if (!recipient) {
      throw new NotFoundException(
        `Recipient user with id ${dto.recipientId} not found`,
      );
    }

    return this.prisma.$transaction(async (tx) => {
      const listing = await tx.surplusListing.findUnique({
        where: { id: dto.listingId },
      });

      if (!listing) {
        throw new NotFoundException(`Listing with id ${dto.listingId} not found`);
      }

      if (listing.remainingQuantity < dto.quantity) {
        throw new BadRequestException(
          `Only ${listing.remainingQuantity} ${listing.unit} remaining`,
        );
      }

      const reservation = await tx.reservation.create({
        data: {
          listingId: dto.listingId,
          recipientId: dto.recipientId,
          quantityClaimed: dto.quantity,
          pickupCode: this.generatePickupCode(),
        },
      });

      await tx.surplusListing.update({
        where: { id: dto.listingId },
        data: {
          remainingQuantity: listing.remainingQuantity - dto.quantity,
        },
      });

      return reservation;
    });
  }

  async findAll() {
    return this.prisma.reservation.findMany({
      orderBy: { reservedAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
    });

    if (!reservation) {
      throw new NotFoundException(`Reservation with id ${id} not found`);
    }

    return reservation;
  }
}