import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'about': { paramsTuple?: []; params?: {} }
    'teachings': { paramsTuple?: []; params?: {} }
    'programme': { paramsTuple?: []; params?: {} }
    'team': { paramsTuple?: []; params?: {} }
    'testimonials': { paramsTuple?: []; params?: {} }
    'testimonials.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'google.redirect': { paramsTuple?: []; params?: {} }
    'google.callback': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'dashboard.testimonials.index': { paramsTuple?: []; params?: {} }
    'dashboard.testimonials.video': { paramsTuple?: []; params?: {} }
    'dashboard.content.index': { paramsTuple: [ParamValue]; params: {'kind': ParamValue} }
    'dashboard.content.store': { paramsTuple: [ParamValue]; params: {'kind': ParamValue} }
    'dashboard.content.update': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.content.edit': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.content.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.content.workflow': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.testimonials.workflow': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.testimonials.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.testimonials.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.destroy': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'about': { paramsTuple?: []; params?: {} }
    'teachings': { paramsTuple?: []; params?: {} }
    'programme': { paramsTuple?: []; params?: {} }
    'team': { paramsTuple?: []; params?: {} }
    'testimonials': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'google.redirect': { paramsTuple?: []; params?: {} }
    'google.callback': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'dashboard.testimonials.index': { paramsTuple?: []; params?: {} }
    'dashboard.content.index': { paramsTuple: [ParamValue]; params: {'kind': ParamValue} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'about': { paramsTuple?: []; params?: {} }
    'teachings': { paramsTuple?: []; params?: {} }
    'programme': { paramsTuple?: []; params?: {} }
    'team': { paramsTuple?: []; params?: {} }
    'testimonials': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'google.redirect': { paramsTuple?: []; params?: {} }
    'google.callback': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'dashboard.testimonials.index': { paramsTuple?: []; params?: {} }
    'dashboard.content.index': { paramsTuple: [ParamValue]; params: {'kind': ParamValue} }
  }
  POST: {
    'testimonials.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard.testimonials.video': { paramsTuple?: []; params?: {} }
    'dashboard.content.store': { paramsTuple: [ParamValue]; params: {'kind': ParamValue} }
    'dashboard.content.edit': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.content.workflow': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
    'dashboard.testimonials.workflow': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.testimonials.publish': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'dashboard.testimonials.reject': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'session.destroy': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'dashboard.content.update': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
  }
  DELETE: {
    'dashboard.content.destroy': { paramsTuple: [ParamValue,ParamValue]; params: {'kind': ParamValue,'id': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}