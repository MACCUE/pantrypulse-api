import { randomBytes } from 'crypto';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ReservationStatus } from '../generated/prisma/enums';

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

      if (listing.status !== 'AVAILABLE') {
        throw new BadRequestException('Listing is no longer available');
      }
      if (listing.pickupEnd <= new Date()) {
        throw new BadRequestException('The pickup window has ended');
      }
      if (listing.expiresAt <= new Date()) {
        throw new BadRequestException('The listing has expired');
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
          status: listing.remainingQuantity - dto.quantity === 0 ? 'CLAIMED' : listing.status,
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

async complete(id: string, pickupCode: string) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id },
        include: { listing: true },
      });

      if (!reservation) {
        throw new NotFoundException(`Reservation with id ${id} not found`);
      }

      if (reservation.pickupCode !== pickupCode) {
        throw new BadRequestException('Invalid pickup code');
      }

      if (reservation.status === ReservationStatus.PICKED_UP) {
        throw new BadRequestException('Reservation has already been picked up');
      }

      const updated = await tx.reservation.update({
        where: { id },
        data: {
          status: ReservationStatus.PICKED_UP,
          completedAt: new Date(),
        },
      });

      const estimatedMealsEquiv = reservation.quantityClaimed * 2;
      const estimatedKgSaved = Number((reservation.quantityClaimed * 0.5).toFixed(2));

      await tx.impactLog.create({
        data: {
          listingId: reservation.listingId,
          reservationId: reservation.id,
          estimatedMealsEquiv,
          estimatedKgSaved,
        },
      });

      return updated;
    });
}}