import { useRef } from "react";
import { format } from "date-fns";
import { Printer } from "lucide-react";
import { printElement } from "@/lib/print";
import { useI18n } from "@/lib/i18n";
import { formatNumber, type GarageSettings, type NextService } from "@/lib/service-status";
import { QrCode } from "@/components/QrCode";
import logoAsset from "@/assets/sabri-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

export type StickerData = {
  customerName: string;
  brand: string;
  model: string;
  year?: number | null | undefined;
  plate: string;
  mileage: number;
  lastDate?: string | null | undefined;
  lastMileage?: number | null | undefined;
  oilBrand?: string | null | undefined;
  oilViscosity?: string | null | undefined;
  publicUrl: string;
  next: NextService;
  settings?: GarageSettings | null | undefined;
};

/** ستيكر الخدمة بمقاس 60×90 مم (نفس التصميم في الطباعة والمعاينة) */
export function ServiceSticker({ data }: { data: StickerData }) {
  const { t } = useI18n();
  const s = data.settings;
  return (
    <div className="print-sticker">
      <div className="ps-head">
        <img src={logoAsset.url} alt="" className="ps-logo" />
        <div className="ps-head-txt">
          <p className="ps-garage">{s?.name || t("appName")}</p>
          <p className="ps-tag">{s?.phone || s?.whatsapp || ""}</p>
        </div>
      </div>

      <div className="ps-id">
        <p className="ps-customer">{data.customerName || "—"}</p>
        <p className="ps-vehicle">
          {data.brand} {data.model} {data.year ?? ""}
        </p>
        <p className="ps-plate">{data.plate}</p>
      </div>

      <div className="ps-qr">
        <QrCode value={data.publicUrl} size={112} />
      </div>
      <p className="ps-scan">امسح الكود لعرض سجل الصيانة</p>

      <div className="ps-rows">
        <div className="ps-row">
          <span>{t("lastService")}</span>
          <b>{data.lastDate ?? "—"}</b>
        </div>
        <div className="ps-row">
          <span>{t("mileage")}</span>
          <b dir="ltr">
            {formatNumber(data.lastMileage ?? data.mileage)} {t("km")}
          </b>
        </div>
        <div className="ps-row ps-hl">
          <span>{t("nextService")}</span>
          <b dir="ltr">
            {data.next.nextKm ? formatNumber(data.next.nextKm) : "—"} {t("km")}
          </b>
        </div>
        <div className="ps-row ps-hl">
          <span>{t("estimatedNext")}</span>
          <b>{data.next.nextDate ?? "—"}</b>
        </div>
        <div className="ps-row">
          <span>{t("oilBrand")}</span>
          <b>
            {data.oilBrand || "—"} {data.oilViscosity ?? ""}
          </b>
        </div>
      </div>

      <div className="ps-foot">
        <span className="ps-addr">{s?.address || ""}</span>
        <span className="ps-date" dir="ltr">
          {format(new Date(), "yyyy-MM-dd")}
        </span>
      </div>
    </div>
  );
}

/** نافذة معاينة الطباعة مع زر طباعة مباشر */
export function PrintPreviewDialog({ data, trigger }: { data: StickerData; trigger: React.ReactNode }) {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  return (
    <Dialog>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="no-print max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("printPreview")}</DialogTitle>
        </DialogHeader>
        <div className="sticker-preview rounded-2xl bg-secondary/60 p-6">
          <div ref={ref}>
            <ServiceSticker data={data} />
          </div>
        </div>
        <p className="text-center text-xs text-muted-foreground">{t("stickerNote")}</p>
        <Button className="glow-red w-full" onClick={() => printElement(ref.current)}>
          <Printer className="size-4" />
          {t("printNow")}
        </Button>
      </DialogContent>
    </Dialog>
  );
}
