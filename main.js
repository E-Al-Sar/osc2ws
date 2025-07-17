"use strict"

var InOSC = require("./in_osc").InOSC;
var OutWebSocket = require("./out_ws").OutWebSocket;
const { UserNotifications } = require("./user-notifications");
const { NotificationSystem } = require("./notification-system");
const { WebInterface } = require("./web-interface");
const internalIp = require('internal-ip');
var colors = require('colors/safe');


// --------------------------------------

var OutputManager=function()
{
    this._outputs=[];
}

OutputManager.prototype.add=function(o)
{
    this._outputs.push(o);
}

OutputManager.prototype.send=function(msg)
{
    // console.log('[send]',msg.id,':',typeof msg.v);

    for(var i=0;i<this._outputs.length;i++)
    {
        this._outputs[i].send(msg);
    }
}

// --------------------------------------

console.log(colors.underline.cyan("local ip:",''+internalIp.v4.sync()));

const output=new OutputManager();
const outWs=new OutWebSocket();
outWs.start();
output.add(outWs);

// --------------------------------------
// User Notifications System
console.log(colors.underline.magenta("Starting User Notifications System"));

const notificationSystem = new NotificationSystem();
const userNotifications = new UserNotifications();

// Connect the notification system to user notifications
userNotifications.addNotificationCallback((notification) => {
    notificationSystem.handleNotification(notification);
    
    // Also send to WebSocket clients
    output.send({
        type: 'user-notification',
        data: notification
    });
});

// Test notifications on startup (optional)
// notificationSystem.testNotifications();

// --------------------------------------
// Web Interface
console.log(colors.underline.cyan("Starting Web Interface"));

const webInterface = new WebInterface(userNotifications, notificationSystem, 8080);
webInterface.start();

// --------------------------------------

const osc=new InOSC(output);
