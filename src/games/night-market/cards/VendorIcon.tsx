import { stallSprite } from '../assets';
import { VENDOR_BLURB } from '../constants';
import { t } from '../messages';
import type { VendorType } from '../types';
import { ZoomImage } from '@/ui';

interface VendorIconProps {
  readonly vendor: VendorType;
  /** Click the picture to see it large with its description. */
  readonly zoom?: boolean;
}

/** Small stall picture used wherever a vendor type is listed. */
export const VendorIcon = ({ vendor, zoom = false }: VendorIconProps) => {
  const name = t(`vendor.${vendor}`);

  if (!zoom) return <img className="nm-vicon" src={stallSprite(vendor)} alt="" aria-hidden="true" draggable={false} />;

  return (
    <span title={`${name}: ${VENDOR_BLURB[vendor]}`}>
      <ZoomImage className="nm-vicon" src={stallSprite(vendor)} alt={name} labels={{ enlarge: t('enlargeStall'), close: t('close') }}
        caption={<><strong>{name}</strong><p>{VENDOR_BLURB[vendor]}</p></>} />
    </span>
  );
};
