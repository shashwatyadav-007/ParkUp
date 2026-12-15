import mongoose from 'mongoose';

import { assertTestAddresses } from './testAddresses.js';

// Every Mongoose connection goes through the driver's MongoClient, so this one
// check covers them all. It runs before any network activity.
const { MongoClient } = mongoose.mongo;
const connect = MongoClient.prototype.connect;

MongoClient.prototype.connect = async function guardedConnect() {
  assertTestAddresses(this.options.hosts);
  return connect.call(this);
};
