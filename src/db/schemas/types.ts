import { customType } from "drizzle-orm/pg-core";

export const temporalDate = customType<{ data: Temporal.PlainDate; driverData: string }>({
  dataType: () => "date",
  toDriver: (v) => v.toString(),
  fromDriver: (v) => Temporal.PlainDate.from(v),
});

export const temporalDateTime = customType<{ data: Temporal.Instant; driverData: string }>({
  dataType: () => "timestamp with time zone",
  toDriver: (v) => v.toString(),
  fromDriver: (v) => Temporal.Instant.from(v),
});
