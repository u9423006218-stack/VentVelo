import React, { useMemo } from 'react';
import {
  INCREDIT_AGENT_UID,
  INCREDIT_POPUP_URL,
  INCREDIT_WIDGET_URL,
} from '../../config/incredit';

export interface IncreditWidgetProps {
  itemTitle?: string;
  itemPrice?: number | string;
  period?: number | string;
  clientName?: string;
  clientSurname?: string;
  clientPk?: string;
  clientPhone?: string;
  clientEmail?: string;
  promo?: string;
  customValue?: string;
  lang?: 'lv' | 'ru';
  width?: number;
  height?: number;
  returnUrl?: string;
  className?: string;
}

export function buildIncreditPopupUrl(props: Omit<IncreditWidgetProps, 'width' | 'height' | 'className' | 'returnUrl'>): string {
  const params = new URLSearchParams();
  params.set('uid', INCREDIT_AGENT_UID);
  params.set('lang', props.lang || 'lv');
  if (props.itemTitle) params.set('webapi_form_item_title', props.itemTitle);
  if (props.itemPrice !== undefined && props.itemPrice !== '') {
    params.set('webapi_form_item_price', String(props.itemPrice));
  }
  if (props.period !== undefined && props.period !== '') {
    params.set('webapi_form_period', String(props.period));
  }
  if (props.clientName) params.set('webapi_form_client_name', props.clientName);
  if (props.clientSurname) params.set('webapi_form_client_surname', props.clientSurname);
  if (props.clientPk) params.set('webapi_form_client_pk', props.clientPk);
  if (props.clientPhone) params.set('webapi_form_client_phone', props.clientPhone);
  if (props.clientEmail) params.set('webapi_form_client_email', props.clientEmail);
  if (props.promo) params.set('webapi_form_promo', props.promo);
  if (props.customValue) params.set('webapi_form_custom_value', props.customValue);
  return `${INCREDIT_POPUP_URL}?${params.toString()}`;
}

export const IncreditWidget: React.FC<IncreditWidgetProps> = ({
  itemTitle = '',
  itemPrice = '',
  period = '',
  clientName = '',
  clientSurname = '',
  clientPk = '',
  clientPhone = '',
  clientEmail = '',
  promo = '',
  customValue = 'ventvelo',
  lang = 'lv',
  width = 280,
  height = 148,
  returnUrl = 'https://www.ventvelo.lv/paldies/',
  className = '',
}) => {
  const iframeSrc = useMemo(() => {
    const params = new URLSearchParams();
    params.set('webapi_agent_uid', INCREDIT_AGENT_UID);
    params.set('webapi_style_width', String(width));
    params.set('webapi_style_height', String(height));
    params.set('lang', lang);
    if (itemTitle) params.set('webapi_form_item_title', itemTitle);
    if (itemPrice !== '') params.set('webapi_form_item_price', String(itemPrice));
    if (period !== '') params.set('webapi_form_period', String(period));
    if (clientName) params.set('webapi_form_client_name', clientName);
    if (clientSurname) params.set('webapi_form_client_surname', clientSurname);
    if (clientPk) params.set('webapi_form_client_pk', clientPk);
    if (clientPhone) params.set('webapi_form_client_phone', clientPhone);
    if (clientEmail) params.set('webapi_form_client_email', clientEmail);
    if (promo) params.set('webapi_form_promo', promo);
    if (customValue) params.set('webapi_form_custom_value', customValue);
    if (returnUrl) params.set('webapi_return_url', returnUrl);
    return `${INCREDIT_WIDGET_URL}?${params.toString()}`;
  }, [
    width,
    height,
    lang,
    itemTitle,
    itemPrice,
    period,
    clientName,
    clientSurname,
    clientPk,
    clientPhone,
    clientEmail,
    promo,
    customValue,
    returnUrl,
  ]);

  return (
    <div className={`w-full flex justify-center sm:justify-start ${className}`}>
      <iframe
        src={iframeSrc}
        title="Incredit tiešsaistes nomaksas pieteikums"
        width={width}
        height={height}
        className="border-0 rounded-xl bg-white max-w-full overflow-hidden"
        loading="lazy"
        scrolling="no"
      />
    </div>
  );
};
