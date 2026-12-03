import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateListingDto } from './dto/create-listing.dto';

@Injectable()
export class ListingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateListingDto) {
    const donor = await this.prisma.user.findUnique({
      where: { id: dto.donorId },
    });

    if (!donor) {
      throw new NotFoundException(`Donor user with id ${dto.donorId} not found`);
    }
return this.prisma.surplusListing.create({
      data: {
        donorId: dto.donorId,
        title: dto.title,
        description: dto.description ?? null,
        category: dto.category,
        totalQuantity: dto.totalQuantity,
        remainingQuantity: dto.remainingQuantity ?? dto.totalQuantity,
        unit: dto.unit,
        expiresAt: new Date(dto.expiresAt),
        pickupStart: new Date(dto.pickupStart),
        pickupEnd: new Date(dto.pickupEnd),
      },
    });
  }

  async findAll() {
    return this.prisma.surplusListing.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string) {
    const listing = await this.prisma.surplusListing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundException(`Listing with id ${id} not found`);
    }

    return listing;
  }
}