export class Msg {
  static error(success: boolean, msg: string, data?: any, status = 400) {
    return {
      success,
      msg,
      status,
      data,
    };
  }
  static msg(success: boolean, msg: string, data?: any, status = 201) {
    return {
      success,
      msg,
      data,
      status,
    };
  }
}
