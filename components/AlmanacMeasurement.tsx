'use client';
import {useEffect} from 'react';
import {trackFunnel} from '@/lib/funnel-client';
export default function AlmanacMeasurement({mode='day',contextKey=''}:{mode?:'day'|'search'|'compare';contextKey?:string}){
  useEffect(()=>{void(async()=>{
    await trackFunnel('almanac_view');
    if(mode!=='day')await trackFunnel('almanac_search');
    if(mode==='compare')await trackFunnel('almanac_compare');
  })();},[mode,contextKey]);
  return null;
}
